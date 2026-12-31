import { useRef, useState, useEffect, useLayoutEffect, useMemo } from 'react';
import { Group, Rect, Shape } from 'react-konva';
import { CanvasHtml } from './CanvasHtml';
import type Konva from 'konva';
import type { CanvasNode, TextNodeData } from '../../types/data';
import { undoBatchEnd, undoBatchStart } from '../../stores/useCanvasStore';
import { useCanvasStore } from '../../stores/useCanvasStore';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { useDrawStore } from '../../stores/useDrawStore';
import { useToolStore } from '../../stores/useToolStore';
import { isNodeInteractive } from '../../utils/toolConfig';
import { generateId } from '../../utils/ids';
import {
  MIN_TEXT_WIDTH,
  MAX_TEXT_WIDTH,
  MIN_TEXT_HEIGHT,
  columnLeft,
  columnWidth,
} from '../../utils/pageLayout';
import { multiDragStart, multiDragMove, multiDragEnd, multiDragBounds } from '../../utils/multiDrag';
import { TextEditor } from './TextEditor';
import { calculateObjectSnap, calculateScrollSnap, type SnapGuide } from './SnapGuides';
import { markdownToHtml, markdownBoxStyle } from '../../utils/renderMarkdown';
import { toggleTaskAt } from '../../text/doc';
import { reflowAfterHeightChange } from '../../utils/columnReflow';
import { greekBars, greekSceneFunc, isLightFill } from '../../utils/greekText';
import { markTextMeasured, pinNode, unpinNode } from '../../utils/viewCulling';

// Handle powernote:// internal links
function handleInternalLink(href: string) {
  // Format: powernote://section-id/page-id
  const match = href.match(/^powernote:\/\/([^/]+)\/(.+)$/);
  if (!match) return;
  const [, sectionId, pageId] = match;
  const ws = useWorkspaceStore.getState();
  const canvas = useCanvasStore.getState();

  // Save current page nodes + strokes before navigating
  ws.savePageNodes(canvas.nodes);
  ws.savePageStrokes(useDrawStore.getState().strokes);
  ws.setActivePage(sectionId, pageId);

  const section = ws.workspace.sections.find((s) => s.id === sectionId);
  const page = section?.pages.find((p) => p.id === pageId);
  canvas.loadPageNodes(page?.nodes ?? []);
  useDrawStore.getState().loadPageStrokes(page?.strokes ?? []);
}

interface TextNodeProps {
  node: CanvasNode;
  isSelected: boolean;
  onSelect: (id: string, additive: boolean) => void;
  stageScale: number;
  autoEdit?: boolean;
  greek?: boolean;
  onSnapChange: (lines: SnapGuide[]) => void;
}

export function TextNode({ node, isSelected, onSelect, stageScale, autoEdit, greek, onSnapChange }: TextNodeProps) {
  const data = node.data as TextNodeData;
  const groupRef = useRef<Konva.Group>(null);
  const htmlRef = useRef<HTMLDivElement>(null);
  const updateNode = useCanvasStore((s) => s.updateNode);
  const updateNodeSilent = useCanvasStore((s) => s.updateNodeSilent);
  const [isEditing, setIsEditing] = useState(!!autoEdit);
  // Where the edit was opened from, so the caret lands under the pointer.
  const [caretAt, setCaretAt] = useState<{ x: number; y: number } | null>(null);
  const [hovered, setHovered] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  // Only allow drag/hover in interactive modes (not draw or lasso)
  // The derived flag, not the tool: a tool switch must not repaint every block.
  const isInteractive = useToolStore((s) => isNodeInteractive(s.activeTool));

  // Very low zoom: bars instead of HTML. A selected or edited block keeps its text.
  const asBars = !!greek && !isSelected && !isEditing;

  // Parse markdown to HTML (with math pre-processing and clickable checkboxes)
  const renderedHtml = useMemo(() => markdownToHtml(data.text), [data.text]);

  // Height auto-sizes to laid-out content at the intentional width.
  // Width is intentional (page default or user resize) — never shrink-to-content.
  // Measured right after the paint so the click area is never stale, and
  // again a moment later once fonts and math have settled.
  useLayoutEffect(() => {
    // No HTML in bars mode, so nothing to measure.
    if (asBars) return;
    const measure = () => {
      if (!htmlRef.current) return;
      const h = Math.max(MIN_TEXT_HEIGHT, htmlRef.current.offsetHeight);
      if (Math.abs(h - (node.height || 0)) > 2) {
        // Pack the band when a block grows or shrinks. Neighbours (including
        // diagrams) move; a silent height write would overlap them.
        if (!reflowAfterHeightChange(node.id, h)) {
          updateNodeSilent(node.id, { height: h });
        }
      }
    };
    measure();
    const timer = setTimeout(() => {
      measure();
      // Height is now known for this text and width, so the block may be left
      // unmounted while out of view (REQ-CANVAS-047). A measure that changed
      // the height re-runs this effect and lands here again.
      if (htmlRef.current) markTextMeasured(node);
    }, 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderedHtml, node.id, node.width, node.height, updateNodeSilent, asBars]);

  // An open editor must survive the view moving away from it.
  useEffect(() => {
    if (!isEditing) return;
    pinNode(node.id);
    return () => unpinNode(node.id);
  }, [isEditing, node.id]);

  // Enter / F2 on the selected block opens it with the caret at the end (REQ-TEXT-059).
  useEffect(() => {
    const open = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== node.id) return;
      setCaretAt(null);
      setIsEditing(true);
    };
    window.addEventListener('powerscroll:open-text-edit', open);
    return () => window.removeEventListener('powerscroll:open-text-edit', open);
  }, [node.id]);

  const clampTextWidth = (w: number) =>
    Math.min(MAX_TEXT_WIDTH, Math.max(MIN_TEXT_WIDTH, w));

  const handleWidthResizeMove = (
    e: Konva.KonvaEventObject<DragEvent>,
    side: 'left' | 'right',
  ) => {
    e.cancelBubble = true;
    const handle = e.target;
    const hx = handle.x() + 5; // handle center in local coords
    const current = useCanvasStore.getState().nodes.find((n) => n.id === node.id);
    if (!current) return;

    let newW = current.width;
    let newX = current.x;

    if (side === 'right') {
      newW = clampTextWidth(hx);
    } else {
      // Keep right edge fixed while dragging left edge
      newW = clampTextWidth(current.width - hx);
      newX = current.x + (current.width - newW);
    }

    updateNodeSilent(node.id, { x: newX, y: current.y, width: newW });

    // Snap handle back to edge (re-render will also correct)
    handle.x(side === 'right' ? newW - 5 : -5);
    handle.y(Math.max(MIN_TEXT_HEIGHT, current.height || MIN_TEXT_HEIGHT) / 2 - 5);
  };

  const handleDragStart = (e: Konva.KonvaEventObject<DragEvent>) => {
    // Ctrl+Alt+drag: duplicate the node, drag the duplicate
    if ((e.evt.ctrlKey || e.evt.metaKey) && e.evt.altKey) {
      const duplicate: CanvasNode = {
        ...node,
        id: generateId(),
        data: { ...node.data },
      };
      useCanvasStore.getState().addNode(duplicate);
    }
    multiDragStart(node.id, e.target.x(), e.target.y());
  };

  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    multiDragMove(node.id, e.target.x(), e.target.y(), e.target.getStage());
    const allNodes = useCanvasStore.getState().nodes;
    const draggedBounds = multiDragBounds(node.id, e.target.x(), e.target.y(), {
      id: node.id,
      x: e.target.x(),
      y: e.target.y(),
      width: node.width,
      height: node.height || 30,
    });
    const page = useWorkspaceStore.getState().getActivePage();
    const scrolls = page?.scrolls;
    const scrollSnap = calculateScrollSnap(
      { x: e.target.x(), y: e.target.y(), width: node.width },
      (c) => columnLeft(c, scrolls),
      (c) => columnWidth(c, scrolls),
      scrolls?.length ?? 0,
    );
    const objectSnap = calculateObjectSnap(draggedBounds, allNodes, {
      snapToObjects: useToolStore.getState().drawOptions.snapToObjects,
      shiftKey: e.evt.shiftKey,
      viewportScale: useCanvasStore.getState().viewport.scale,
    });
    const xSnapped = objectSnap.lines.some((line) => ('kind' in line ? line.axis === 'x' : line.type === 'vertical'));
    const x = xSnapped ? e.target.x() + objectSnap.x - draggedBounds.x : scrollSnap.x;
    const y = e.target.y() + objectSnap.y - draggedBounds.y;
    onSnapChange([...(xSnapped || !scrollSnap.line ? [] : [scrollSnap.line]), ...objectSnap.lines]);
    e.target.position({ x, y });
    multiDragMove(node.id, x, y, e.target.getStage());
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    onSnapChange([]); // Clear guides
    multiDragEnd(node.id, e.target.x(), e.target.y());
  };

  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
  };

  const handleClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    const tool = useToolStore.getState().activeTool;
    if (tool === 'select' || tool === 'text' || tool === 'image') {
      const additive = e.evt.ctrlKey || e.evt.metaKey;
      onSelect(node.id, additive);
    }
  };

  const handleDblClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    const tool = useToolStore.getState().activeTool;
    if (tool === 'select' || tool === 'text' || tool === 'image') {
      onSelect(node.id, false);
      const evt = e.evt as MouseEvent & TouchEvent;
      const point = evt.changedTouches?.[0] ?? evt;
      setCaretAt(typeof point.clientX === 'number' ? { x: point.clientX, y: point.clientY } : null);
      setIsEditing(true);
    }
  };

  const handleFinishEdit = (newText: string, escape?: boolean, changed?: boolean) => {
    setIsEditing(false);
    // Formatting lives in the text: an edited block drops any whole-block
    // bold/italic of old files, now carried as marks (REQ-TEXT-052). An
    // unchanged session leaves the data exactly as it was (REQ-TEXT-064).
    if (changed || newText !== data.text) {
      updateNode(node.id, {
        data: { ...data, text: newText, fontStyle: 'normal' },
      });
    }
    undoBatchEnd(); // End batch started on text placement (if any)
    // Escape lets go of the block (REQ-TEXT-048): nothing stays selected, so
    // the next press drags it rather than landing on its handles. The editor
    // is gone, so the keyboard is back on the canvas.
    if (escape) useCanvasStore.getState().clearSelection();
  };

  const handleCancelEdit = () => {
    undoBatchEnd(); // End batch even on cancel
    setIsEditing(false);
  };

  const bars = useMemo(
    () => (asBars ? greekBars(data.text ?? '', data.fontSize || 16, Math.max(node.width, MIN_TEXT_WIDTH), Math.max(node.height || MIN_TEXT_HEIGHT, MIN_TEXT_HEIGHT)) : null),
    [asBars, data.text, data.fontSize, node.width, node.height],
  );
  if (isEditing) {
    return (
      <TextEditor
        node={node}
        stageScale={stageScale}
        caretAt={caretAt}
        onFinish={handleFinishEdit}
        onCancel={handleCancelEdit}
      />
    );
  }

  const hasContent = data.text && data.text.trim().length > 0;
  const boxW = Math.max(node.width, MIN_TEXT_WIDTH);
  const boxH = Math.max(node.height || MIN_TEXT_HEIGHT, MIN_TEXT_HEIGHT);
  const showWidthHandles = isSelected && isInteractive;

  return (
    <Group
      ref={groupRef}
      nodeId={node.id}
      x={node.x}
      y={node.y}
      width={boxW}
      height={boxH}
      draggable={isInteractive}
      listening={isInteractive}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onMouseDown={handleMouseDown}
      onMouseEnter={(e) => {
        if (!isInteractive) return;
        setHovered(true);
        const stage = e.target.getStage();
        if (stage) stage.container().style.cursor = 'pointer';
      }}
      onMouseLeave={(e) => {
        if (!isInteractive) return;
        setHovered(false);
        const stage = e.target.getStage();
        if (stage) stage.container().style.cursor = 'default';
      }}
    >
      {/* Invisible hit area for click/dblclick — matches intentional box size */}
      <Rect
        id={node.id}
        x={-4}
        y={-4}
        width={boxW + 8}
        height={boxH + 8}
        fill="transparent"
        onClick={handleClick}
        onTap={handleClick}
        onDblClick={handleDblClick}
        onDblTap={handleDblClick}
      />

      {/* Markdown-rendered HTML overlay — selection highlight applied via CSS */}
      {bars && (
        <Shape
          name="text-greek"
          listening={false}
          perfectDrawEnabled={false}
          sceneFunc={greekSceneFunc}
          bars={bars}
          light={isLightFill(data.fill)}
        />
      )}

      {!bars && (<CanvasHtml
        revealId={node.id}
        divProps={{
          style: { pointerEvents: 'none', zIndex: 1 },
          className: 'powernote-html-overlay',
        }}
      >
        <div
          ref={htmlRef}
          className={`powernote-markdown ${isSelected ? 'powernote-markdown--selected' : ''} ${hovered && !isSelected ? 'powernote-markdown--hovered' : ''}`}
          onClick={(e) => {
            const target = e.target as HTMLElement;
            // Handle checkbox clicks
            if (target.tagName === 'INPUT' && target.getAttribute('type') === 'checkbox') {
              e.stopPropagation();
              const checkboxes = htmlRef.current?.querySelectorAll('input[type="checkbox"]');
              if (checkboxes) {
                const idx = Array.from(checkboxes).indexOf(target as HTMLInputElement);
                if (idx >= 0) {
                  const newText = toggleTaskAt(data.text, idx);
                  updateNode(node.id, { data: { ...data, text: newText } });
                }
              }
            }
            // Handle link clicks
            if (target.tagName === 'A') {
              e.stopPropagation();
              e.preventDefault();
              const href = target.getAttribute('href') || '';
              if (href.startsWith('powernote://')) {
                handleInternalLink(href);
              } else if (href.startsWith('http://') || href.startsWith('https://')) {
                window.open(href, '_blank', 'noopener');
              }
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setContextMenu({ x: e.clientX, y: e.clientY });
          }}
          style={markdownBoxStyle(data, boxW, hasContent ? data.fill : '#999999')}
          dangerouslySetInnerHTML={{
            __html: hasContent ? renderedHtml : '<p>Double-click to edit</p>',
          }}
        />
        {/* Context menu for inserting links */}
        {contextMenu && (
          <LinkContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            onInsertLink={(sectionId, pageId, pageTitle) => {
              const link = `[${pageTitle}](powernote://${sectionId}/${pageId})`;
              updateNode(node.id, {
                data: { ...data, text: data.text + '\n' + link },
              });
              setContextMenu(null);
            }}
            onClose={() => setContextMenu(null)}
          />
        )}
      </CanvasHtml>)}

      {/* Width-only resize handles (height stays content-driven) */}
      {showWidthHandles &&
        (
          [
            { side: 'left' as const, cx: 0 },
            { side: 'right' as const, cx: boxW },
          ] as const
        ).map(({ side, cx }) => (
          <Rect
            key={`text-w-${side}`}
            name={`text-width-handle-${side}`}
            x={cx - 5}
            y={boxH / 2 - 5}
            width={10}
            height={10}
            fill="#ffffff"
            stroke="#2563eb"
            strokeWidth={1}
            cornerRadius={2}
            draggable
            onMouseDown={(e) => {
              e.cancelBubble = true;
            }}
            onMouseEnter={(e) => {
              e.target.getStage()!.container().style.cursor = 'ew-resize';
            }}
            onMouseLeave={(e) => {
              e.target.getStage()!.container().style.cursor = 'default';
            }}
            onDragStart={(e) => {
              e.cancelBubble = true;
              // One undo entry for the whole resize gesture
              undoBatchStart(useCanvasStore.getState().nodes);
            }}
            onDragMove={(e) => handleWidthResizeMove(e, side)}
            onDragEnd={(e) => {
              e.cancelBubble = true;
              undoBatchEnd();
              // Snap handle to final edge
              const current = useCanvasStore.getState().nodes.find((n) => n.id === node.id);
              if (current) {
                e.target.x(side === 'right' ? current.width - 5 : -5);
                e.target.y(Math.max(MIN_TEXT_HEIGHT, current.height || MIN_TEXT_HEIGHT) / 2 - 5);
              }
            }}
          />
        ))}
    </Group>
  );
}

function LinkContextMenu({
  x,
  y,
  onInsertLink,
  onClose,
}: {
  x: number;
  y: number;
  onInsertLink: (sectionId: string, pageId: string, pageTitle: string) => void;
  onClose: () => void;
}) {
  const workspace = useWorkspaceStore((s) => s.workspace);
  const [showPages, setShowPages] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      data-testid="link-context-menu"
      style={{
        position: 'fixed',
        left: x,
        top: y,
        background: '#fff',
        border: '1px solid #ddd',
        borderRadius: 6,
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        zIndex: 9999,
        minWidth: 180,
        padding: '4px 0',
        fontSize: 13,
        pointerEvents: 'auto',
      }}
    >
      {!showPages ? (
        <div
          style={{ padding: '6px 12px', cursor: 'pointer' }}
          onClick={() => setShowPages(true)}
          onMouseOver={(e) => ((e.target as HTMLElement).style.background = '#f0f0f0')}
          onMouseOut={(e) => ((e.target as HTMLElement).style.background = 'transparent')}
        >
          Insert Link to Page...
        </div>
      ) : (
        <div style={{ maxHeight: 200, overflowY: 'auto' }}>
          {workspace.sections.map((section) =>
            section.pages.map((page) => (
              <div
                key={page.id}
                style={{ padding: '4px 12px', cursor: 'pointer' }}
                onClick={() => onInsertLink(section.id, page.id, page.title)}
                onMouseOver={(e) => ((e.target as HTMLElement).style.background = '#f0f0f0')}
                onMouseOut={(e) => ((e.target as HTMLElement).style.background = 'transparent')}
              >
                {section.title} / {page.title}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

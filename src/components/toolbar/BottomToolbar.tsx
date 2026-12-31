import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useToolStore } from '../../stores/useToolStore';
import { useCanvasStore } from '../../stores/useCanvasStore';
import { TextToolbar } from './TextToolbar';
import { ImageToolbar } from './ImageToolbar';
import { DrawToolbar } from './DrawToolbar';
import { ShapeToolbar } from './ShapeToolbar';
import { GroupToolbar, useGroupControls } from './GroupToolbar';
import type { TextOptions, ShapeOptions, ShapeNodeData } from '../../types/data';
import './BottomToolbar.css';

// Remember the last creation tool so we can show its toolbar in select mode
let lastToolbarTool: string | null = null;

/** Below this the gap under the visible area is browser chrome, not a keyboard. */
const KEYBOARD_MIN_HEIGHT = 120;

/** Height the on-screen keyboard covers at the bottom of the page. Phones slide it over the page without a resize. */
function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const covered = window.innerHeight - vv.height - vv.offsetTop;
      setInset(Math.abs(vv.scale - 1) < 0.01 && covered > KEYBOARD_MIN_HEIGHT ? Math.round(covered) : 0);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  return inset;
}

/** The scrolling strip that carries the bars; `data-more` says on which side controls are cut off. */
function ToolbarStrip({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState<'none' | 'start' | 'end' | 'both'>('none');
  const keyboardInset = useKeyboardInset();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const start = el.scrollLeft > 2;
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      setMore(start && end ? 'both' : start ? 'start' : end ? 'end' : 'none');
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => {
      el.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [children]);

  return (
    <div
      ref={ref}
      className="bottom-toolbar"
      data-testid="bottom-toolbar"
      data-more={more}
      style={{ '--keyboard-inset': `${keyboardInset}px` } as React.CSSProperties}
    >
      {children}
    </div>
  );
}

export function BottomToolbar() {
  const activeTool = useToolStore((s) => s.activeTool);
  const textOptions = useToolStore((s) => s.textOptions);
  const setTextOptions = useToolStore((s) => s.setTextOptions);
  const shapeOptions = useToolStore((s) => s.shapeOptions);
  const setShapeOptions = useToolStore((s) => s.setShapeOptions);

  const selectedNodeIds = useCanvasStore((s) => s.selectedNodeIds);
  const nodes = useCanvasStore((s) => s.nodes);
  const updateNode = useCanvasStore((s) => s.updateNode);
  const hasGroupControls = useGroupControls() !== null;

  // Track last creation tool (not select/lasso/hand)
  if (activeTool !== 'select' && activeTool !== 'lasso' && activeTool !== 'hand') {
    lastToolbarTool = activeTool;
  }

  // Find the first selected node
  const selectedNode = selectedNodeIds.length === 1
    ? nodes.find((n) => n.id === selectedNodeIds[0])
    : null;

  const selectedTextNode = selectedNode?.type === 'text' ? selectedNode : null;
  const selectedImageNode = selectedNode?.type === 'image' ? selectedNode : null;
  const selectedShapeNode = selectedNode?.type === 'shape' ? selectedNode : null;
  const selectedImageCount = nodes.filter(
    (n) => selectedNodeIds.includes(n.id) && n.type === 'image',
  ).length;
  const allSelectedAreImages =
    selectedNodeIds.length > 1 && selectedImageCount === selectedNodeIds.length;
  // Every selected text block gets the text toolbar, so Bold can format them all (REQ-TEXT-050).
  const selectedTextNodes = nodes.filter((n) => selectedNodeIds.includes(n.id) && n.type === 'text');
  const allSelectedAreText = selectedNodeIds.length > 0 && selectedTextNodes.length === selectedNodeIds.length;

  // In select mode: show toolbar for selected node type, or last creation tool's toolbar
  const effectiveTool = activeTool === 'select' ? lastToolbarTool : activeTool;

  // Determine context — selected node takes priority
  const isDrawContext = effectiveTool === 'draw';
  const isShapeContext = effectiveTool === 'shape' || !!selectedShapeNode;
  const isImageContext = effectiveTool === 'image' || !!selectedImageNode || allSelectedAreImages;
  const isTextContext = effectiveTool === 'text' || !!selectedTextNode || allSelectedAreText;

  // The group segment is deliberately outside the context chain below. A
  // diagram matches no context at all, so gating it the same way is what left
  // the bar completely empty for the one selection that most needed a control.
  const group = hasGroupControls ? <GroupToolbar /> : null;

  if (!isTextContext && !isImageContext && !isDrawContext && !isShapeContext) {
    if (!group) return null;
    return (
      <ToolbarStrip>
        {group}
      </ToolbarStrip>
    );
  }

  if (isDrawContext && !selectedShapeNode && !selectedImageNode && !selectedTextNode) {
    return (
      <ToolbarStrip>
        <DrawToolbar />
        {group}
      </ToolbarStrip>
    );
  }

  if (isShapeContext) {
    const currentShapeOptions: ShapeOptions = selectedShapeNode
      ? {
          shapeType: (selectedShapeNode.data as ShapeNodeData).shapeType,
          fill: (selectedShapeNode.data as ShapeNodeData).fill,
          stroke: (selectedShapeNode.data as ShapeNodeData).stroke,
          strokeWidth: (selectedShapeNode.data as ShapeNodeData).strokeWidth,
          strokeDash: (selectedShapeNode.data as ShapeNodeData).strokeDash,
          opacity: (selectedShapeNode.data as ShapeNodeData).opacity ?? 1,
        }
      : shapeOptions;

    const handleShapeChange = (updates: Partial<ShapeOptions>) => {
      if (selectedShapeNode) {
        updateNode(selectedShapeNode.id, {
          data: { ...selectedShapeNode.data, ...updates },
        });
      } else {
        setShapeOptions(updates);
      }
    };

    return (
      <ToolbarStrip>
        <ShapeToolbar options={currentShapeOptions} onChange={handleShapeChange} hasSelectedShape={!!selectedShapeNode} />
        {group}
      </ToolbarStrip>
    );
  }

  if (isImageContext) {
    return (
      <ToolbarStrip>
        <ImageToolbar node={selectedImageNode ?? undefined} />
        {group}
      </ToolbarStrip>
    );
  }

  const firstTextNode = selectedTextNode ?? (allSelectedAreText ? selectedTextNodes[0] : null);
  const currentOptions: TextOptions = firstTextNode
    ? {
        fontSize: (firstTextNode.data as any).fontSize,
        fontFamily: (firstTextNode.data as any).fontFamily,
        fontStyle: (firstTextNode.data as any).fontStyle,
        fill: (firstTextNode.data as any).fill,
      }
    : textOptions;

  const handleChange = (updates: Partial<TextOptions>) => {
    if (firstTextNode) {
      for (const node of selectedTextNodes) {
        updateNode(node.id, { data: { ...node.data, ...updates } });
      }
    } else {
      setTextOptions(updates);
    }
  };

  return (
    <ToolbarStrip>
      <TextToolbar options={currentOptions} onChange={handleChange} selectedTextNodes={selectedTextNodes} />
      {group}
    </ToolbarStrip>
  );
}

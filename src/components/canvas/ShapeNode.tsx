import { useEffect, useRef, useState } from 'react';
import { Group, Rect, Ellipse, Line, Arrow, Circle, Arc, Text } from 'react-konva';
import type Konva from 'konva';
import type { CanvasNode, ShapeNodeData } from '../../types/data';
import { useCanvasStore } from '../../stores/useCanvasStore';
import { useToolStore } from '../../stores/useToolStore';
import { useGroupStore } from '../../stores/useGroupStore';
import { ARROW_GAP, arrowPath, labelInk, polygonPoints, roundedPolygon } from '../../canvas/shapeLook';
import { useDrawStore } from '../../stores/useDrawStore';
import { isNodeInteractive } from '../../utils/toolConfig';
import { generateId } from '../../utils/ids';
import { multiDragStart, multiDragMove, multiDragEnd, multiDragBounds } from '../../utils/multiDrag';
import { calculateObjectSnap, calculateScrollSnap, type SnapGuide } from './SnapGuides';
import { columnLeft, columnWidth } from '../../utils/pageLayout';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { useHistoryStore } from '../../stores/useHistoryStore';
import { bindingCandidate, closestPointOnOutline, fixedPointFor } from '../../utils/arrowBinding';
import { BindingHint } from './BindingHint';
import { ShapeLabelEditor, isClosedLabelShape, measureShapeLabelHeight, shapeLabelBox, shapeLabelFontSize } from './ShapeLabelEditor';
import { defaultTextOptions } from '../../utils/defaults';

interface ShapeNodeProps {
  node: CanvasNode;
  isSelected: boolean;
  onSelect: (id: string, additive: boolean) => void;
  stageScale: number;
  onSnapChange: (lines: SnapGuide[]) => void;
}

export function ShapeNode({ node, isSelected, onSelect, stageScale, onSnapChange }: ShapeNodeProps) {
  const data = node.data as ShapeNodeData;
  const groupRef = useRef<Konva.Group>(null);
  const updateNode = useCanvasStore((s) => s.updateNode);
  const updateNodeSilent = useCanvasStore((s) => s.updateNodeSilent);
  const [hovered, setHovered] = useState(false);
  const [bindingHint, setBindingHint] = useState<{ targetId: string; point: { x: number; y: number } } | null>(null);
  const [isEditingLabel, setIsEditingLabel] = useState(false);

  const openLabelEditor = () => {
    if (isClosedLabelShape(node)) setIsEditingLabel(true);
  };

  // The global canvas keyboard hook has no component-local editor state.
  // This small event keeps Enter scoped to the currently mounted shape node.
  useEffect(() => {
    const open = (event: Event) => {
      if ((event as CustomEvent<string>).detail === node.id) setIsEditingLabel(true);
    };
    window.addEventListener('powerscroll:open-shape-label', open);
    return () => window.removeEventListener('powerscroll:open-shape-label', open);
  }, [node.id]);

  const handleDragStart = (e: Konva.KonvaEventObject<DragEvent>) => {
    // Ctrl+drag duplicates shapes; duplicate arrows intentionally start free.
    if (e.evt.ctrlKey || e.evt.metaKey) {
      const duplicate: CanvasNode = {
        ...node,
        id: generateId(),
        data: data.shapeType === 'arrow' || data.shapeType === 'line'
          ? { ...node.data, startBinding: null, endBinding: null }
          : { ...node.data },
        boundElements: undefined,
      };
      useCanvasStore.getState().addNode(duplicate);
    }
    if (data.shapeType === 'arrow' || data.shapeType === 'line') {
      const canvas = useCanvasStore.getState();
      if (data.startBinding) canvas.setArrowBinding(node.id, 'start', null);
      if (data.endBinding) canvas.setArrowBinding(node.id, 'end', null);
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
      height: node.height,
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
    onSnapChange([]);
    multiDragEnd(node.id, e.target.x(), e.target.y());
  };

  const handleClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    const tool = useToolStore.getState().activeTool;
    // Only allow selection in select/shape/text modes, not in draw/lasso
    if (tool === 'select' || tool === 'text' || tool === 'image') {
      onSelect(node.id, e.evt.ctrlKey || e.evt.metaKey);
    }
  };

  const handleDblClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    if (node.groupId) {
      const editing = useGroupStore.getState().editingGroupId;
      if (editing !== node.groupId) {
        useGroupStore.getState().enterIsolation(node.groupId);
        // Select only this member inside isolation
        useCanvasStore.setState({ selectedNodeIds: [node.id] });
        useDrawStore.getState().selectStrokes([]);
        return;
      }
    }
    onSelect(node.id, false);
    openLabelEditor();
  };

  const finishLabelEdit = (text: string) => {
    setIsEditingLabel(false);
    const current = useCanvasStore.getState().nodes.find((item) => item.id === node.id);
    if (!current || current.type !== 'shape') return;
    const currentData = current.data as ShapeNodeData;
    const trimmed = text.trim();
    const nextData = { ...currentData };
    if (trimmed) nextData.label = { ...currentData.label, text };
    else delete nextData.label;

    const box = shapeLabelBox(current);
    let height = current.height;
    if (trimmed && box) {
      const needed = measureShapeLabelHeight(text, box.width, currentData);
      if (needed > box.height) {
        if (currentData.shapeType === 'rect') height = needed + 16;
        else if (currentData.shapeType === 'circle') height = needed * Math.SQRT2;
        else height = needed * 2; // diamond and lower-half triangle boxes
      }
    }
    useHistoryStore.getState().batchStart();
    useHistoryStore.getState().record();
    try {
      updateNodeSilent(node.id, { data: nextData, height });
    } finally {
      useHistoryStore.getState().batchEnd();
    }
  };

  const fill = data.fill === 'transparent' ? undefined : data.fill;
  const stroke = data.stroke;
  const strokeWidth = data.strokeWidth;
  const dash = data.strokeDash.length > 0 ? data.strokeDash : undefined;
  const w = node.width;
  const h = node.height;

  // For arrows/lines: w and h are signed (direction vector).
  // Compute bounding box for hit area and highlight overlays.
  const isLinear = data.shapeType === 'arrow' || data.shapeType === 'line';
  const hitX = isLinear ? Math.min(0, w) : 0;
  const hitY = isLinear ? Math.min(0, h) : 0;
  const hitW = isLinear ? Math.abs(w) : w;
  const hitH = isLinear ? Math.abs(h) : h;
  // Pad linear hit area so thin lines are clickable
  const hitPad = isLinear ? Math.max(10, strokeWidth * 3) : 0;

  // Only allow drag/hover in interactive modes (not draw or lasso)
  // The derived flag, not the tool: a tool switch must not repaint every block.
  const isInteractive = useToolStore((s) => isNodeInteractive(s.activeTool));

  return (
    <Group
      ref={groupRef}
      nodeId={node.id}
      x={node.x}
      y={node.y}
      rotation={data.rotation ?? 0}
      opacity={data.opacity ?? 1}
      width={isLinear ? hitW : w}
      height={isLinear ? hitH : h}
      draggable={isInteractive}
      listening={isInteractive}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
      onTap={handleClick}
      onDblClick={handleDblClick}
      onDblTap={handleDblClick}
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
      {/* Invisible hit area — padded for lines/arrows */}
      <Rect
        id={node.id}
        x={hitX - hitPad}
        y={hitY - hitPad}
        width={hitW + hitPad * 2}
        height={hitH + hitPad * 2}
        fill="transparent"
        listening={true}
      />

      {/* Render shape based on type */}
      {data.shapeType === 'rect' && (
        <Rect
          width={w}
          height={h}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          dash={dash}
          cornerRadius={data.cornerRadius ?? 0}
          listening={false}
        />
      )}

      {/* Stroked half-circle — a UML required-interface socket. innerRadius ===
          outerRadius degenerates the ring sector to a plain arc line, and
          `rotation` turns the opening to face its ball. */}
      {data.shapeType === 'arc' && (
        <Arc
          x={w / 2}
          y={h / 2}
          innerRadius={Math.abs(w) / 2}
          outerRadius={Math.abs(w) / 2}
          angle={180}
          stroke={stroke}
          strokeWidth={strokeWidth}
          dash={dash}
          listening={false}
        />
      )}

      {data.shapeType === 'circle' && (
        <Ellipse
          x={w / 2}
          y={h / 2}
          radiusX={w / 2}
          radiusY={h / 2}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          dash={dash}
          listening={false}
        />
      )}

      {data.shapeType === 'triangle' && (
        <Line
          points={polygonPoints('triangle', w, h)}
          closed
          sceneFunc={roundedPolygon(data.cornerRadius ?? 0)}
          lineJoin="round"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          dash={dash}
          listening={false}
        />
      )}

      {data.shapeType === 'diamond' && (
        <Line
          points={polygonPoints('diamond', w, h)}
          closed
          sceneFunc={roundedPolygon(data.cornerRadius ?? 0)}
          lineJoin="round"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          dash={dash}
          listening={false}
        />
      )}

      {data.shapeType === 'arrow' && (
        <Arrow
          points={[0, 0, w, h]}
          sceneFunc={arrowPath(data.startBinding ? ARROW_GAP : 0, data.endBinding ? ARROW_GAP : 0)}
          stroke={stroke}
          strokeWidth={strokeWidth}
          dash={dash}
          listening={false}
        />
      )}

      {data.shapeType === 'line' && (
        <Line
          points={[0, 0, w, h]}
          stroke={stroke}
          strokeWidth={strokeWidth}
          dash={dash}
          lineCap="round"
          listening={false}
        />
      )}

      {data.label?.text && !isEditingLabel && (() => {
        const box = shapeLabelBox(node);
        if (!box) return null;
        return <Text
          name="shape-label"
          x={box.x}
          y={box.y}
          width={box.width}
          height={box.height}
          text={data.label.text}
          fontSize={shapeLabelFontSize(data)}
          fontFamily={defaultTextOptions.fontFamily}
          fontStyle="500"
          fill={labelInk(data.fill, stroke)}
          align="center"
          verticalAlign="middle"
          wrap="word"
          lineHeight={1.2}
          listening={false}
        />;
      })()}

      {isEditingLabel && (
        <ShapeLabelEditor
          node={node}
          onFinish={finishLabelEdit}
          onCancel={() => setIsEditingLabel(false)}
        />
      )}

      {/* Hover highlight */}
      {hovered && !isSelected && !isLinear && (
        <Rect
          x={hitX}
          y={hitY}
          width={hitW}
          height={hitH}
          fill="transparent"
          stroke="#93c5fd"
          strokeWidth={1.5 / stageScale}
          listening={false}
        />
      )}
      {hovered && !isSelected && isLinear && (
        <Line
          points={[0, 0, w, h]}
          stroke="#93c5fd"
          strokeWidth={Math.max(strokeWidth + 4, 6) / stageScale}
          lineCap="round"
          listening={false}
        />
      )}

      {/* Selection highlight */}
      {isSelected && !isLinear && (
        <Rect
          x={hitX}
          y={hitY}
          width={hitW}
          height={hitH}
          fill="transparent"
          stroke="#2563eb"
          strokeWidth={2 / stageScale}
          dash={[6 / stageScale, 4 / stageScale]}
          listening={false}
        />
      )}

      {/* Vertex handles for arrows/lines — replaces standard Transformer */}
      {isSelected && isLinear && isInteractive && (
        <>
          {/* Start vertex handle (at 0,0 relative to Group) */}
          <Circle
            x={0}
            y={0}
            radius={6 / stageScale}
            fill="#ffffff"
            stroke="#2563eb"
            strokeWidth={2 / stageScale}
            draggable
            onDragStart={(e) => {
              e.cancelBubble = true;
              useHistoryStore.getState().batchStart();
            }}
            onMouseEnter={(e) => {
              const stage = e.target.getStage();
              if (stage) stage.container().style.cursor = 'grab';
            }}
            onMouseLeave={(e) => {
              const stage = e.target.getStage();
              if (stage) stage.container().style.cursor = 'default';
            }}
            onDragMove={(e) => {
              e.cancelBubble = true;
              const dx = e.target.x();
              const dy = e.target.y();
              e.target.x(0);
              e.target.y(0);
              const current = useCanvasStore.getState().nodes.find((item) => item.id === node.id) ?? node;
              const point = { x: current.x + dx, y: current.y + dy };
              const candidate = e.evt.ctrlKey || e.evt.metaKey ? null : bindingCandidate(useCanvasStore.getState().nodes, point, node.id, 12 / useCanvasStore.getState().viewport.scale);
              setBindingHint(candidate ? { targetId: candidate.id, point: closestPointOnOutline(candidate, point) } : null);
              // Live update: move start point, adjust direction vector.
              updateNodeSilent(node.id, {
                x: point.x,
                y: point.y,
                width: current.width - dx,
                height: current.height - dy,
              });
            }}
            onDragEnd={(e) => {
              e.cancelBubble = true;
              e.target.x(0);
              e.target.y(0);
              const current = useCanvasStore.getState().nodes.find((item) => item.id === node.id) ?? node;
              const candidate = e.evt.ctrlKey || e.evt.metaKey ? null : bindingCandidate(useCanvasStore.getState().nodes, { x: current.x, y: current.y }, node.id, 12 / useCanvasStore.getState().viewport.scale);
              const start = candidate ? closestPointOnOutline(candidate, { x: current.x, y: current.y }) : { x: current.x, y: current.y };
              const end = { x: current.x + current.width, y: current.y + current.height };
              updateNode(node.id, { x: start.x, y: start.y, width: end.x - start.x, height: end.y - start.y });
              useCanvasStore.getState().setArrowBinding(node.id, 'start', candidate ? { elementId: candidate.id, fixedPoint: fixedPointFor(candidate, start) } : null);
              useHistoryStore.getState().batchEnd();
              setBindingHint(null);
            }}
          />

          {/* End vertex handle (at w,h relative to Group) */}
          <Circle
            x={w}
            y={h}
            radius={6 / stageScale}
            fill="#ffffff"
            stroke="#2563eb"
            strokeWidth={2 / stageScale}
            draggable
            onDragStart={(e) => {
              e.cancelBubble = true;
              useHistoryStore.getState().batchStart();
            }}
            onMouseEnter={(e) => {
              const stage = e.target.getStage();
              if (stage) stage.container().style.cursor = 'grab';
            }}
            onMouseLeave={(e) => {
              const stage = e.target.getStage();
              if (stage) stage.container().style.cursor = 'default';
            }}
            onDragMove={(e) => {
              e.cancelBubble = true;
              const current = useCanvasStore.getState().nodes.find((item) => item.id === node.id) ?? node;
              const point = { x: current.x + e.target.x(), y: current.y + e.target.y() };
              const candidate = e.evt.ctrlKey || e.evt.metaKey ? null : bindingCandidate(useCanvasStore.getState().nodes, point, node.id, 12 / useCanvasStore.getState().viewport.scale);
              setBindingHint(candidate ? { targetId: candidate.id, point: closestPointOnOutline(candidate, point) } : null);
              // Live update: end point changes direction vector.
              updateNodeSilent(node.id, {
                width: e.target.x(),
                height: e.target.y(),
              });
            }}
            onDragEnd={(e) => {
              e.cancelBubble = true;
              const current = useCanvasStore.getState().nodes.find((item) => item.id === node.id) ?? node;
              const point = { x: current.x + current.width, y: current.y + current.height };
              const candidate = e.evt.ctrlKey || e.evt.metaKey ? null : bindingCandidate(useCanvasStore.getState().nodes, point, node.id, 12 / useCanvasStore.getState().viewport.scale);
              const end = candidate ? closestPointOnOutline(candidate, point) : point;
              updateNode(node.id, { width: end.x - current.x, height: end.y - current.y });
              useCanvasStore.getState().setArrowBinding(node.id, 'end', candidate ? { elementId: candidate.id, fixedPoint: fixedPointFor(candidate, end) } : null);
              useHistoryStore.getState().batchEnd();
              e.target.x(current.width);
              e.target.y(current.height);
              setBindingHint(null);
            }}
          />
        </>
      )}
      {bindingHint && (() => {
        const target = useCanvasStore.getState().nodes.find((item) => item.id === bindingHint.targetId);
        if (!target) return null;
        return <BindingHint target={target} point={bindingHint.point} scale={stageScale} offset={{ x: node.x, y: node.y }} />;
      })()}
    </Group>
  );
}

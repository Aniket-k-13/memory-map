import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { type Memory, type Node, type Link } from '../lib/db';

interface GraphViewProps {
  memories: Memory[];
  onNodeClick?: (node: Node) => void;
}

export default function GraphView({ memories, onNodeClick }: GraphViewProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || memories.length === 0) return;

    // Build Graph Data
    const nodes: Node[] = [];
    const links: Link[] = [];
    const nodeMap = new Map<string, Node>();

    const getOrCreateNode = (id: string, label: string, type: Node['type'], data?: any) => {
      if (nodeMap.has(id)) return nodeMap.get(id)!;
      const node: Node = { id, label, type, data };
      nodes.push(node);
      nodeMap.set(id, node);
      return node;
    };

    memories.forEach(m => {
      const memoryNode = getOrCreateNode(m.id, m.title, 'memory', m);

      m.tags.forEach(t => {
        const tagId = `tag:${t}`;
        getOrCreateNode(tagId, t, 'tag');
        links.push({ source: m.id, target: tagId, type: 'tag' });
      });

      m.people.forEach(p => {
        const personId = `person:${p}`;
        getOrCreateNode(personId, p, 'person');
        links.push({ source: m.id, target: personId, type: 'person' });
      });
    });

    // Link shared tags/people between memories?
    // Actually, D3 will handle the connections naturally if they point to the same "tag" or "person" node.

    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Define Glow Filter
    const defs = svg.append('defs');
    const filter = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');

    filter.append('feGaussianBlur')
      .attr('stdDeviation', '3')
      .attr('result', 'blur');
    filter.append('feComposite')
      .attr('in', 'SourceGraphic')
      .attr('in2', 'blur')
      .attr('operator', 'over');

    const container = svg.append('g');

    // Zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        container.attr('transform', event.transform);
      });

    svg.call(zoom);

    const simulation = d3.forceSimulation<Node>(nodes)
      .force('link', d3.forceLink<Node, Link>(links).id(d => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(50));

    const link = container.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', 'rgba(255, 255, 255, 0.05)')
      .attr('stroke-width', 1.5);

    const node = container.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('cursor', 'pointer')
      .on('click', (event, d) => onNodeClick?.(d))
      .on('mouseenter', function(event, d: Node) {
        d3.select(this).select('circle').transition().duration(200).attr('r', d.type === 'memory' ? 14 : 10);
        d3.select(this).select('text').transition().duration(200).attr('fill', '#fff').attr('font-size', '12px');
      })
      .on('mouseleave', function(event, d: Node) {
        d3.select(this).select('circle').transition().duration(200).attr('r', d.type === 'memory' ? 10 : 7);
        d3.select(this).select('text').transition().duration(200).attr('fill', '#71717a').attr('font-size', '10px');
      })
      .call(drag(simulation));

    node.append('circle')
      .attr('r', d => d.type === 'memory' ? 10 : 7)
      .attr('fill', d => {
        switch (d.type) {
          case 'memory': return '#3b82f6';
          case 'tag': return '#10b981';
          case 'person': return '#8b5cf6';
          default: return '#71717a';
        }
      })
      .attr('filter', 'url(#glow)')
      .attr('stroke', 'rgba(255,255,255,0.1)')
      .attr('stroke-width', 1);

    node.append('text')
      .attr('dx', 18)
      .attr('dy', 4)
      .text(d => d.label)
      .attr('font-family', 'Inter, sans-serif')
      .attr('font-size', '10px')
      .attr('font-weight', '500')
      .attr('fill', '#71717a')
      .attr('pointer-events', 'none');

    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as any).x)
        .attr('y1', d => (d.source as any).y)
        .attr('x2', d => (d.target as any).x)
        .attr('y2', d => (d.target as any).y);

      node
        .attr('transform', d => `translate(${d.x},${d.y})`);
    });

    function drag(sim: d3.Simulation<Node, undefined>) {
      function dragstarted(event: any) {
        if (!event.active) sim.alphaTarget(0.3).restart();
        event.subject.fx = event.subject.x;
        event.subject.fy = event.subject.y;
      }
      function dragged(event: any) {
        event.subject.fx = event.x;
        event.subject.fy = event.y;
      }
      function dragended(event: any) {
        if (!event.active) sim.alphaTarget(0);
        event.subject.fx = null;
        event.subject.fy = null;
      }
      return d3.drag<any, any>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended);
    }

    return () => simulation.stop();
  }, [memories, onNodeClick]);

  return (
    <div className="w-full h-full bg-zinc-950 relative overflow-hidden">
      <svg ref={svgRef} className="w-full h-full" />
      <div className="absolute top-6 left-6 flex flex-col gap-2 pointer-events-none">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-text-muted mb-2">Graph Legend</div>
        <div className="flex items-center gap-3 text-[10px] font-medium text-text-secondary bg-white/5 backdrop-blur-md px-3 py-2 rounded-lg border border-white/5">
          <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_#3b82f6]" /> Memory
        </div>
        <div className="flex items-center gap-3 text-[10px] font-medium text-text-secondary bg-white/5 backdrop-blur-md px-3 py-2 rounded-lg border border-white/5">
          <div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_8px_#8b5cf6]" /> Person
        </div>
        <div className="flex items-center gap-3 text-[10px] font-medium text-text-secondary bg-white/5 backdrop-blur-md px-3 py-2 rounded-lg border border-white/5">
          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" /> Tag
        </div>
      </div>
    </div>
  );
}

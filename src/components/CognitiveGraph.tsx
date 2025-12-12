// src/components/CognitiveGraph.tsx
import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export type Node = { id: string; label?: string; size?: number; topic?: string };
export type Link = { source: string; target: string; weight?: number };

export interface CognitiveGraphProps {
  nodes: Node[];
  links: Link[];
  width?: number;
  height?: number;
}

const CognitiveGraph: React.FC<CognitiveGraphProps> = ({ nodes = [], links = [], width = 800, height = 300 }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    // make local copies so d3 can mutate coordinates safely
    const localNodes = nodes.map((n) => ({ ...n })) as d3.SimulationNodeDatum[];
    const localLinks = links.map((l) => ({ ...l })) as any[]; 

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const gLinks = svg.append("g").attr("class", "links");
    const gNodes = svg.append("g").attr("class", "nodes");

    // arrow marker
    svg.append("defs")
      .append("marker")
      .attr("id", "arrow")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 18)
      .attr("refY", 0)
      .attr("markerWidth", 5)
      .attr("markerHeight", 5)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", "#64748b") // slate-500
      .attr("opacity", 0.6);

    // simulation
    const sim = d3
      .forceSimulation(localNodes)
      // STABILITY TUNING:
      // 1. Charge set to -300 (high repulsion) for sparsity
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2))
      // 2. Gentle gravity to keep graph centered
      .force("x", d3.forceX(width / 2).strength(0.05))
      .force("y", d3.forceY(height / 2).strength(0.05))
      .force(
        "link",
        d3.forceLink(localLinks)
          .id((d: any) => d.id)
          // 3. Link distance 150 for more space
          .distance(150)
          .strength(0.8)
      )
      // 4. Collision buffer
      .force("collide", d3.forceCollide().radius((d: any) => ((d as any).size || 6) + 20))
      .velocityDecay(0.6)
      .alpha(0.8)
      .alphaTarget(0);

    // links
    const linkSelection = gLinks
      .selectAll("line")
      .data(localLinks, (d: any) => `${d.source.id || d.source}-${d.target.id || d.target}`);

    const linkEnter = linkSelection
      .enter()
      .append("line")
      .attr("stroke-width", (d: any) => Math.max(1, (d.weight || 1)))
      .attr("stroke", "#475569")
      .attr("opacity", 0.0)
      .attr("marker-end", "url(#arrow)");

    linkEnter.transition().duration(400).attr("opacity", 0.5);

    const link = linkEnter.merge(linkSelection as any);

    // nodes
    const nodeSelection = gNodes.selectAll<SVGGElement, any>("g.node").data(localNodes, (d: any) => d.id);

    const nodeEnter = nodeSelection
      .enter()
      .append("g")
      .attr("class", "node")
      .style("cursor", "pointer")
      .call(
        d3
          .drag<SVGGElement, any>()
          .on("start", (event, d: any) => {
            if (!event.active) sim.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on("drag", (event, d: any) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on("end", (event, d: any) => {
            if (!event.active) sim.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      );

    nodeEnter
      .append("circle")
      .attr("r", (d: any) => (d.size || 6))
      .attr("fill", "#06b6d4") // cyan-500
      .attr("stroke", "#083344") // cyan-950
      .attr("stroke-width", 2)
      .attr("opacity", 0.0)
      .transition()
      .duration(400)
      .attr("opacity", 1);

    nodeEnter
      .append("text")
      .text((d: any) => d.label || d.id)
      .attr("x", 12)
      .attr("y", 4)
      .attr("fill", "#e2e8f0") // slate-200
      .attr("font-size", "12px")
      .attr("font-family", "monospace")
      .attr("pointer-events", "none")
      .attr("opacity", 0.0)
      .style("text-shadow", "0 1px 2px rgba(0,0,0,0.8)")
      .transition()
      .duration(400)
      .attr("opacity", 1);

    const node = nodeEnter.merge(nodeSelection as any);

    // tick handler
    const ticked = () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node.attr("transform", (d: any) => `translate(${d.x},${d.y})`);
    };

    sim.on("tick", ticked);

    // Cleanup function strictly returning void
    return () => {
      sim.stop();
      if(svgRef.current) {
         d3.select(svgRef.current).selectAll("*").remove();
      }
    };
  }, [nodes, links, width, height]);

  return <svg ref={svgRef} width={width} height={height} className="overflow-visible" />;
};

export default CognitiveGraph;

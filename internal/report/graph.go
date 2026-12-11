package report

import "breakpoint/internal/trace"

const columnWidth = 220

const rowHeight = 84

const margin = 24

const nodeWidth = 144

const nodeHeight = 44

type nodeView struct {
	Name string
	X    int
	Y    int
	MidY int
}

type edgeView struct {
	FromX  int
	FromY  int
	ToX    int
	ToY    int
	LabelX int
	LabelY int
	Calls  int
	Caller string
	Callee string
}

type graphView struct {
	Width  int
	Height int
	Nodes  []nodeView
	Edges  []edgeView
}

func depths(graph trace.Graph) map[string]int {
	depth := map[string]int{}
	for range graph.Services {
		for _, edge := range graph.Edges {
			depth[edge.Callee] = max(depth[edge.Callee], depth[edge.Caller]+1)
		}
	}
	return depth
}

func layout(graph trace.Graph) graphView {
	depth := depths(graph)
	counts := map[int]int{}
	maxRows := 0
	for _, name := range graph.Services {
		counts[depth[name]]++
		maxRows = max(maxRows, counts[depth[name]])
	}
	rows := map[int]int{}
	positions := map[string]nodeView{}
	view := graphView{}
	for _, name := range graph.Services {
		column := depth[name]
		node := nodeView{Name: name, X: margin + column*columnWidth, Y: margin + rows[column]*rowHeight + (maxRows-counts[column])*rowHeight/2}
		node.MidY = node.Y + nodeHeight/2
		rows[column]++
		positions[name] = node
		view.Nodes = append(view.Nodes, node)
		view.Width = max(view.Width, node.X+nodeWidth+margin)
		view.Height = max(view.Height, node.Y+nodeHeight+margin)
	}
	for _, edge := range graph.Edges {
		view.Edges = append(view.Edges, edgeBetween(positions[edge.Caller], positions[edge.Callee], edge.Calls))
	}
	return view
}

func edgeBetween(from, to nodeView, calls int) edgeView {
	fromX, toX := from.X+nodeWidth, to.X
	midY := (from.MidY + to.MidY) / 2
	return edgeView{
		FromX:  fromX,
		FromY:  from.MidY,
		ToX:    toX,
		ToY:    to.MidY,
		LabelX: (fromX + toX) / 2,
		LabelY: midY - 4,
		Calls:  calls,
		Caller: from.Name,
		Callee: to.Name,
	}
}

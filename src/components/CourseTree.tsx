import { Tag, Tree, Typography } from "antd";
import type { TreeDataNode, TreeProps } from "antd";
import type { CourseTreeNode } from "../types/api";

interface Props {
  tree: CourseTreeNode[];
  selectedId: string | null;
  onSelect: (elementId: string) => void;
}

function buildTreeData(nodes: CourseTreeNode[]): TreeDataNode[] {
  return nodes.map((node) => ({
    key: node.id,
    title: (
      <span className="tree-title">
        <span className="tree-title-label">{node.label || node.name}</span>
        <Tag color="blue">{node.type_label}</Tag>
        {node.questions_count > 0 ? (
          <Tag color="green">{node.questions_count}</Tag>
        ) : null}
      </span>
    ),
    children: node.children.length ? buildTreeData(node.children) : undefined,
  }));
}

export default function CourseTree({ tree, selectedId, onSelect }: Props) {
  if (!tree.length) {
    return (
      <Typography.Text type="secondary">
        В структуре курса пока нет элементов.
      </Typography.Text>
    );
  }

  const handleSelect: TreeProps["onSelect"] = (keys) => {
    if (keys.length > 0) {
      onSelect(String(keys[0]));
    }
  };

  return (
    <Tree
      treeData={buildTreeData(tree)}
      defaultExpandAll
      showLine
      blockNode
      selectedKeys={selectedId ? [selectedId] : []}
      onSelect={handleSelect}
    />
  );
}

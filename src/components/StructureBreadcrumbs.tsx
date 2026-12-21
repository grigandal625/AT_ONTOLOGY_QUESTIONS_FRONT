import { Breadcrumb, Button, Dropdown, Space } from "antd";
import { DownOutlined } from "@ant-design/icons";
import type { CourseTreeNode } from "../types/api";

interface Props {
  ontologyLabel: string;
  tree: CourseTreeNode[];
  selectedId: string | null;
  onNavigate: (elementId: string | null) => void;
}

function findPath(
  nodes: CourseTreeNode[],
  targetId: string,
  currentPath: CourseTreeNode[] = [],
): CourseTreeNode[] | null {
  for (const node of nodes) {
    const nextPath = [...currentPath, node];
    if (node.id === targetId) {
      return nextPath;
    }
    const found = findPath(node.children, targetId, nextPath);
    if (found) {
      return found;
    }
  }
  return null;
}

function menuItems(children: CourseTreeNode[]) {
  return children.map((child) => ({
    key: child.id,
    label: `${child.label || child.name} (${child.type_label})`,
  }));
}

function NodeTitle({
  label,
  children,
  onSelectSelf,
  onNavigate,
}: {
  label: string;
  children: CourseTreeNode[];
  onSelectSelf: () => void;
  onNavigate: (elementId: string) => void;
}) {
  return (
    <Space size={4}>
      <Button
        type="link"
        size="small"
        style={{ padding: 0, height: "auto" }}
        onClick={onSelectSelf}
      >
        {label}
      </Button>
      {children.length > 0 ? (
        <Dropdown
          trigger={["click"]}
          menu={{
            items: menuItems(children),
            onClick: ({ key }) => onNavigate(key),
          }}
        >
          <Button
            type="text"
            size="small"
            icon={<DownOutlined />}
            aria-label="Дочерние элементы"
            style={{ padding: 0, height: "auto", minWidth: 0 }}
          />
        </Dropdown>
      ) : null}
    </Space>
  );
}

export default function StructureBreadcrumbs({
  ontologyLabel,
  tree,
  selectedId,
  onNavigate,
}: Props) {
  const path = selectedId ? findPath(tree, selectedId) ?? [] : [];
  const items = [
    {
      key: "ontology",
      title: (
        <NodeTitle
          label={ontologyLabel}
          children={tree}
          onSelectSelf={() => onNavigate(null)}
          onNavigate={(elementId) => onNavigate(elementId)}
        />
      ),
    },
    ...path.map((node) => ({
      key: node.id,
      title: (
        <NodeTitle
          label={node.label || node.name}
          children={node.children}
          onSelectSelf={() => onNavigate(node.id)}
          onNavigate={(elementId) => onNavigate(elementId)}
        />
      ),
    })),
  ];

  return <Breadcrumb items={items} />;
}

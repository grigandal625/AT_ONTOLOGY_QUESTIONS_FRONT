import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Empty,
  Row,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from "antd";
import type { TableProps } from "antd";
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { getErrorMessage } from "../api/client";
import CourseTree from "../components/CourseTree";
import QuestionFormModal from "../components/QuestionFormModal";
import StructureBreadcrumbs from "../components/StructureBreadcrumbs";
import type { CourseTreeNode, Question, QuestionPayload } from "../types/api";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../redux/store";
import {
  createQuestionThunk,
  deleteQuestionThunk,
  fetchQuestions,
  fetchTree,
  setSelectedElement,
  updateQuestionThunk,
} from "../redux/questionsSlice";

function findNode(nodes: CourseTreeNode[], id: string | null): CourseTreeNode | null {
  if (!id) {
    return null;
  }
  for (const node of nodes) {
    if (node.id === id) {
      return node;
    }
    const found = findNode(node.children, id);
    if (found) {
      return found;
    }
  }
  return null;
}

export default function OntologyQuestionsPage() {
  const { id, elementId } = useParams<{ id: string; elementId?: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const {
    ontology,
    tree,
    selectedElementId,
    questions,
    loadingTree,
    loadingQuestions,
    mutationLoading,
    error,
  } = useSelector((state: RootState) => state.questions);
  const [formModal, setFormModal] = useState<{
    mode: "create" | "edit";
    question?: Question;
  } | null>(null);
  const activeElementId = elementId ?? null;

  useEffect(() => {
    if (id) {
      void dispatch(fetchTree(id));
    }
  }, [dispatch, id]);

  useEffect(() => {
    if (!id || loadingTree || !ontology) {
      return;
    }
    if (!activeElementId) {
      if (selectedElementId !== null) {
        dispatch(setSelectedElement(null));
      }
      return;
    }
    if (!findNode(tree, activeElementId)) {
      dispatch(setSelectedElement(null));
      navigate(`/ontologies/${id}`, { replace: true });
      return;
    }
    if (selectedElementId !== activeElementId) {
      dispatch(setSelectedElement(activeElementId));
      void dispatch(fetchQuestions({ ontologyId: id, elementId: activeElementId }));
    }
  }, [
    activeElementId,
    dispatch,
    id,
    loadingTree,
    navigate,
    ontology,
    selectedElementId,
    tree,
  ]);

  const selectedElement = findNode(tree, activeElementId);
  const displayedQuestions =
    selectedElementId === activeElementId ? questions : [];
  const isQuestionsLoading =
    loadingQuestions ||
    (activeElementId !== null && selectedElementId !== activeElementId);

  const goToElement = (nextElementId: string | null) => {
    if (!id) {
      return;
    }
    if (nextElementId === null) {
      navigate(`/ontologies/${id}`);
    } else {
      navigate(`/ontologies/${id}/elements/${nextElementId}`);
    }
  };

  const handleFormSubmit = async (payload: QuestionPayload) => {
    if (!id || !activeElementId || !formModal) {
      return;
    }
    try {
      if (formModal.mode === "create") {
        await dispatch(
          createQuestionThunk({
            ontologyId: id,
            elementId: activeElementId,
            data: payload,
          }),
        ).unwrap();
        message.success("Вопрос создан");
      } else if (formModal.question) {
        await dispatch(
          updateQuestionThunk({
            ontologyId: id,
            elementId: activeElementId,
            questionId: formModal.question.id,
            data: payload,
          }),
        ).unwrap();
        message.success("Вопрос изменён");
      }
      setFormModal(null);
    } catch (err) {
      message.error(getErrorMessage(err));
    }
  };

  const confirmDelete = (question: Question) => {
    modal.confirm({
      title: "Удалить вопрос?",
      content: `Удалить вопрос «${question.question}»?`,
      okText: "Удалить",
      cancelText: "Отмена",
      okButtonProps: { danger: true },
      onOk: async () => {
        if (!id || !activeElementId) {
          return;
        }
        try {
          await dispatch(
            deleteQuestionThunk({
              ontologyId: id,
              elementId: activeElementId,
              questionId: question.id,
            }),
          ).unwrap();
          message.success("Вопрос удалён");
        } catch (err) {
          message.error(getErrorMessage(err));
        }
      },
    });
  };

  const columns: TableProps<Question>["columns"] = [
    {
      title: "Текст вопроса",
      dataIndex: "question",
      key: "question",
    },
    {
      title: "Сложность",
      dataIndex: "difficulty",
      key: "difficulty",
      width: 120,
      render: (value: number) => <Tag color="blue">{value}</Tag>,
    },
    {
      title: "Варианты ответа",
      key: "answers",
      width: 200,
      render: (_, record) => {
        const correctCount = record.answers.filter((item) => item.correct).length;
        return `Правильных: ${correctCount} из ${record.answers.length}`;
      },
    },
    {
      title: "Действия",
      key: "actions",
      width: 200,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => setFormModal({ mode: "edit", question: record })}
          >
            Редактировать
          </Button>
          <Button
            type="link"
            danger
            icon={<DeleteOutlined />}
            onClick={() => confirmDelete(record)}
          >
            Удалить
          </Button>
        </Space>
      ),
    },
  ];

  if (!id) {
    return null;
  }

  return (
    <div className="page-container">
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/")}>
          Назад
        </Button>
      </Space>

      <div style={{ marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {ontology?.label || ontology?.name || "Вопросы к элементам курса"}
        </Typography.Title>
        {ontology?.description ? (
          <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
            {ontology.description}
          </Typography.Paragraph>
        ) : null}
        <Button
          style={{ marginTop: 8 }}
          onClick={() => navigate(`/ontologies/${id}/summary`)}
        >
          Сводная таблица
        </Button>
      </div>

      {ontology ? (
        <div style={{ marginBottom: 16 }}>
          <StructureBreadcrumbs
            ontologyLabel={ontology.label || ontology.name}
            tree={tree}
            selectedId={activeElementId}
            onNavigate={goToElement}
          />
        </div>
      ) : null}

      {error ? (
        <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />
      ) : null}

      <Row gutter={[16, 16]} align="top">
        <Col xs={24} md={9} lg={7}>
          <Card title="Структура курса">
            {loadingTree ? (
              <Space style={{ width: "100%", justifyContent: "center", padding: 24 }}>
                <Spin />
              </Space>
            ) : (
              <CourseTree
                tree={tree}
                selectedId={activeElementId}
                onSelect={(nextElementId) => goToElement(nextElementId)}
              />
            )}
          </Card>
        </Col>
        <Col xs={24} md={15} lg={17}>
          <Card>
            {!selectedElement ? (
              <Empty description="Выберите элемент курса слева" />
            ) : (
              <Space direction="vertical" style={{ width: "100%" }} size="middle">
                <Space
                  style={{ width: "100%", justifyContent: "space-between" }}
                  align="center"
                  wrap
                >
                  <Space align="center" wrap>
                    <Typography.Title level={4} style={{ margin: 0 }}>
                      {selectedElement.label || selectedElement.name}
                    </Typography.Title>
                    <Tag color="blue">{selectedElement.type_label}</Tag>
                  </Space>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => setFormModal({ mode: "create" })}
                  >
                    Добавить вопрос
                  </Button>
                </Space>
                {isQuestionsLoading ? (
                  <Space style={{ width: "100%", justifyContent: "center", padding: 24 }}>
                    <Spin />
                  </Space>
                ) : (
                  <Table<Question>
                    rowKey="id"
                    loading={mutationLoading}
                    columns={columns}
                    dataSource={displayedQuestions}
                    pagination={false}
                    locale={{ emptyText: "Вопросов нет" }}
                  />
                )}
              </Space>
            )}
          </Card>
        </Col>
      </Row>

      <QuestionFormModal
        open={Boolean(formModal)}
        mode={formModal?.mode ?? "create"}
        question={formModal?.question}
        loading={mutationLoading}
        onCancel={() => setFormModal(null)}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
}

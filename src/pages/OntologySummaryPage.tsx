import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  Col,
  Row,
  Segmented,
  Space,
  Spin,
  Table,
  Tabs,
  Tooltip,
  Typography,
} from "antd";
import type { TableProps } from "antd";
import {
  ArrowLeftOutlined,
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  PlusOutlined,
  PrinterOutlined,
} from "@ant-design/icons";
import { getErrorMessage } from "../api/client";
import InlineDifficultyEditor from "../components/InlineDifficultyEditor";
import InlineTextEditor from "../components/InlineTextEditor";
import QuestionFormModal from "../components/QuestionFormModal";
import type {
  CourseTreeNode,
  OntologyQuestion,
  Question,
  QuestionPayload,
} from "../types/api";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../redux/store";
import type {
  SummaryElementEntry,
  SummaryQuestionEntry,
} from "../redux/summarySlice";
import { fetchSummaryTree } from "../redux/summarySlice";
import {
  fetchOntologyQuestions,
  saveOntologyQuestion,
} from "../redux/ontologyQuestionsSlice";

type ViewMode = "edit" | "print";

type EditingCell =
  | { questionId: string; kind: "question" }
  | { questionId: string; kind: "difficulty" }
  | { questionId: string; kind: "answer"; answerIndex: number };

function cellKey(questionId: string, kind: "question" | "answer", answerIndex?: number) {
  return kind === "question"
    ? `${questionId}:question`
    : `${questionId}:answer:${answerIndex}`;
}

function buildSummaryData(
  tree: CourseTreeNode[],
  allQuestions: OntologyQuestion[],
): { elements: SummaryElementEntry[]; questions: SummaryQuestionEntry[] } {
  const questionsByElement = new Map<string, Question[]>();
  for (const item of allQuestions) {
    const question: Question = {
      id: item.id,
      question: item.question,
      difficulty: item.difficulty,
      answers: item.answers,
      bush: item.bush,
    };
    const list = questionsByElement.get(item.element_id) ?? [];
    list.push(question);
    questionsByElement.set(item.element_id, list);
  }

  const elements: SummaryElementEntry[] = [];
  const questions: SummaryQuestionEntry[] = [];
  let elementNumber = 0;
  let questionNumber = 0;

  const walk = (nodes: CourseTreeNode[]) => {
    for (const node of nodes) {
      elementNumber += 1;
      const elementQuestions = questionsByElement.get(node.id) ?? [];
      const questionNumbers = elementQuestions.map(() => {
        questionNumber += 1;
        return questionNumber;
      });
      elements.push({
        element: node,
        elementNumber,
        questionNumbers,
        questions: elementQuestions,
      });
      elementQuestions.forEach((question, index) => {
        questions.push({
          question,
          element: node,
          elementNumber,
          questionNumber: questionNumbers[index],
        });
      });
      walk(node.children);
    }
  };
  walk(tree);
  return { elements, questions };
}

export default function OntologySummaryPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const {
    ontology,
    tree,
    loading: summaryLoading,
    error: summaryError,
  } = useSelector((state: RootState) => state.summary);
  const {
    questions: allQuestions,
    loading: questionsLoading,
    error: questionsError,
  } = useSelector((state: RootState) => state.ontologyQuestions);
  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [savingQuestionIds, setSavingQuestionIds] = useState<Record<string, boolean>>({});
  const [busyAnswerKeys, setBusyAnswerKeys] = useState<Record<string, boolean>>({});
  const [savedAnswerKeys, setSavedAnswerKeys] = useState<Record<string, boolean>>({});
  const [modalQuestionId, setModalQuestionId] = useState<string | null>(null);
  const [modalSaving, setModalSaving] = useState(false);
  const timeoutsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (id) {
      void dispatch(fetchSummaryTree(id));
      void dispatch(fetchOntologyQuestions(id));
    }
  }, [dispatch, id]);

  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => {
      for (const timeout of timeouts) {
        window.clearTimeout(timeout);
      }
      timeouts.clear();
    };
  }, []);

  const { elements, questions } = useMemo(
    () => buildSummaryData(tree, allQuestions),
    [tree, allQuestions],
  );

  const loading = summaryLoading || questionsLoading;
  const error = summaryError || questionsError;
  const canEdit = viewMode === "edit";

  const handleModeChange = (value: ViewMode) => {
    setViewMode(value);
    if (value === "print") {
      setEditingCell(null);
    }
  };

  const handlePrint = () => {
    setEditingCell(null);
    setViewMode("print");
    window.setTimeout(() => window.print(), 50);
  };

  const findEntry = (questionId: string): SummaryQuestionEntry | undefined =>
    questions.find((entry) => entry.question.id === questionId);

  const markQuestionSaving = (questionId: string, value: boolean) => {
    setSavingQuestionIds((previous) => {
      if (value) {
        return { ...previous, [questionId]: true };
      }
      const next = { ...previous };
      delete next[questionId];
      return next;
    });
  };

  const markAnswerBusy = (key: string, value: boolean) => {
    setBusyAnswerKeys((previous) => {
      if (value) {
        return { ...previous, [key]: true };
      }
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const showSavedFeedback = (key: string) => {
    setSavedAnswerKeys((previous) => ({ ...previous, [key]: true }));
    const timeout = window.setTimeout(() => {
      timeoutsRef.current.delete(timeout);
      setSavedAnswerKeys((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }, 1500);
    timeoutsRef.current.add(timeout);
  };

  const saveQuestionData = async (
    entry: SummaryQuestionEntry,
    data: Partial<QuestionPayload>,
  ): Promise<boolean> => {
    if (!id) {
      return false;
    }
    markQuestionSaving(entry.question.id, true);
    try {
      await dispatch(
        saveOntologyQuestion({
          ontologyId: id,
          elementId: entry.element.id,
          questionId: entry.question.id,
          data,
        }),
      ).unwrap();
      return true;
    } catch (err) {
      message.error(getErrorMessage(err));
      return false;
    } finally {
      markQuestionSaving(entry.question.id, false);
    }
  };

  const saveQuestionText = async (
    entry: SummaryQuestionEntry,
    text: string,
  ) => {
    if (!text.trim()) {
      message.warning("Текст вопроса не должен быть пустым");
      return;
    }
    const saved = await saveQuestionData(entry, { question: text.trim() });
    if (saved) {
      setEditingCell(null);
    }
  };

  const saveDifficulty = async (
    entry: SummaryQuestionEntry,
    difficulty: number,
  ) => {
    if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 3) {
      message.warning("Сложность должна быть целым числом от 1 до 3");
      return;
    }
    const saved = await saveQuestionData(entry, { difficulty });
    if (saved) {
      setEditingCell(null);
    }
  };

  const saveAnswerText = async (
    entry: SummaryQuestionEntry,
    answerIndex: number,
    text: string,
  ) => {
    if (!text.trim()) {
      message.warning("Текст ответа не должен быть пустым");
      return;
    }
    const answers = entry.question.answers.map((item, index) =>
      index === answerIndex ? { ...item, answer: text.trim() } : { ...item },
    );
    const saved = await saveQuestionData(entry, { answers });
    if (saved) {
      setEditingCell(null);
    }
  };

  const handleToggleCorrect = async (
    entry: SummaryQuestionEntry,
    answerIndex: number,
    checked: boolean,
  ) => {
    const key = cellKey(entry.question.id, "answer", answerIndex);
    if (busyAnswerKeys[key] || savingQuestionIds[entry.question.id]) {
      return;
    }
    const answers = entry.question.answers.map((item, index) =>
      index === answerIndex ? { ...item, correct: checked } : { ...item },
    );
    markAnswerBusy(key, true);
    const saved = await saveQuestionData(entry, { answers });
    markAnswerBusy(key, false);
    if (saved) {
      showSavedFeedback(key);
    }
  };

  const handleAddAnswer = async (entry: SummaryQuestionEntry) => {
    if (savingQuestionIds[entry.question.id]) {
      return;
    }
    const previousCount = entry.question.answers.length;
    const answers = [
      ...entry.question.answers.map((item) => ({ ...item })),
      { answer: "Новый вариант", correct: false },
    ];
    const saved = await saveQuestionData(entry, { answers });
    if (saved) {
      setEditingCell({
        questionId: entry.question.id,
        kind: "answer",
        answerIndex: previousCount,
      });
    }
  };

  const handleDeleteAnswer = async (
    entry: SummaryQuestionEntry,
    answerIndex: number,
  ) => {
    if (savingQuestionIds[entry.question.id]) {
      return;
    }
    const remaining = entry.question.answers.filter((_, index) => index !== answerIndex);
    if (remaining.length < 2) {
      message.warning("В вопросе должно остаться не менее двух вариантов ответа");
      return;
    }
    if (!remaining.some((item) => item.correct)) {
      message.warning("В вопросе должен остаться минимум один правильный ответ");
      return;
    }
    if (!remaining.some((item) => !item.correct)) {
      message.warning("В вопросе должен остаться минимум один неправильный ответ");
      return;
    }
    const saved = await saveQuestionData(entry, { answers: remaining });
    if (saved) {
      setEditingCell((current) =>
        current &&
        current.questionId === entry.question.id &&
        current.kind === "answer"
          ? null
          : current,
      );
    }
  };

  const confirmDeleteAnswer = (
    entry: SummaryQuestionEntry,
    answerIndex: number,
  ) => {
    const answer = entry.question.answers[answerIndex];
    if (!answer) {
      return;
    }
    modal.confirm({
      title: "Удалить вариант ответа?",
      content: `Удалить вариант ответа «${answer.answer}»?`,
      okText: "Удалить",
      cancelText: "Отмена",
      okButtonProps: { danger: true },
      onOk: async () => {
        await handleDeleteAnswer(entry, answerIndex);
      },
    });
  };

  const modalEntry = modalQuestionId ? findEntry(modalQuestionId) : undefined;

  const handleModalSubmit = async (payload: QuestionPayload) => {
    if (!modalEntry) {
      return;
    }
    setModalSaving(true);
    try {
      const saved = await saveQuestionData(modalEntry, payload);
      if (saved) {
        message.success("Вопрос изменён");
        setModalQuestionId(null);
      }
    } finally {
      setModalSaving(false);
    }
  };

  const elementColumns: TableProps<SummaryElementEntry>["columns"] = [
    {
      title: "Номер элемента",
      key: "elementNumber",
      width: 150,
      render: (_, entry) => `Элемент ${entry.elementNumber}`,
    },
    {
      title: "Название элемента курса/дисциплины",
      key: "name",
      render: (_, entry) =>
        canEdit ? (
          <Typography.Link
            onClick={() => {
              if (id) {
                navigate(`/ontologies/${id}/elements/${entry.element.id}`);
              }
            }}
          >
            {entry.element.label || entry.element.name}
          </Typography.Link>
        ) : (
          <span>{entry.element.label || entry.element.name}</span>
        ),
    },
    {
      title: "Количество вопросов",
      key: "questionsCount",
      width: 180,
      render: (_, entry) => entry.questions.length,
    },
    {
      title: "Список вопросов",
      key: "questionLinks",
      className: "summary-element-questions-cell",
      render: (_, entry) => (
        <div className="summary-question-list">
          {entry.questions.map((question, index) => (
            <div className="summary-question-list-row" key={question.id}>
              {canEdit ? (
                <Typography.Link onClick={() => setModalQuestionId(question.id)}>
                  Вопрос {entry.questionNumbers[index]}
                </Typography.Link>
              ) : (
                <span>Вопрос {entry.questionNumbers[index]}</span>
              )}
            </div>
          ))}
        </div>
      ),
    },
  ];

  const questionColumns: TableProps<SummaryQuestionEntry>["columns"] = [
    {
      title: "Вопрос №",
      key: "questionNumber",
      width: 110,
      render: (_, entry) =>
        canEdit ? (
          <Typography.Link onClick={() => setModalQuestionId(entry.question.id)}>
            Вопрос {entry.questionNumber}
          </Typography.Link>
        ) : (
          <span>Вопрос {entry.questionNumber}</span>
        ),
    },
    {
      title: "Элемент №",
      key: "elementNumber",
      width: 110,
      render: (_, entry) => (
        <Tooltip title={entry.element.label || entry.element.name}>
          {canEdit ? (
            <Typography.Link
              onClick={() => {
                if (id) {
                  navigate(`/ontologies/${id}/elements/${entry.element.id}`);
                }
              }}
            >
              Элемент {entry.elementNumber}
            </Typography.Link>
          ) : (
            <span>Элемент {entry.elementNumber}</span>
          )}
        </Tooltip>
      ),
    },
    {
      title: "Текст вопроса",
      key: "question",
      width: 240,
      render: (_, entry) => {
        const isEditing =
          editingCell?.questionId === entry.question.id &&
          editingCell.kind === "question";
        return (
          <InlineTextEditor
            value={entry.question.question}
            editing={isEditing}
            disabled={!canEdit}
            saving={Boolean(savingQuestionIds[entry.question.id])}
            onStart={() =>
              setEditingCell({
                questionId: entry.question.id,
                kind: "question",
              })
            }
            onCancel={() => setEditingCell(null)}
            onSave={(value) => saveQuestionText(entry, value)}
          />
        );
      },
    },
    {
      title: "Сложность",
      key: "difficulty",
      width: 100,
      render: (_, entry) => (
        <InlineDifficultyEditor
          value={entry.question.difficulty}
          editing={
            editingCell?.questionId === entry.question.id &&
            editingCell.kind === "difficulty"
          }
          disabled={!canEdit}
          saving={Boolean(savingQuestionIds[entry.question.id])}
          onStart={() =>
            setEditingCell({
              questionId: entry.question.id,
              kind: "difficulty",
            })
          }
          onCancel={() => setEditingCell(null)}
          onSave={(value) => saveDifficulty(entry, value)}
        />
      ),
    },
    {
      title: "Ответы",
      key: "answers",
      className: "summary-answers-cell",
      render: (_, entry) => (
        <Space direction="vertical" style={{ width: "100%" }} size={4}>
          {entry.question.answers.map((answer, answerIndex) => {
            const key = cellKey(entry.question.id, "answer", answerIndex);
            const isEditing =
              editingCell?.questionId === entry.question.id &&
              editingCell.kind === "answer" &&
              editingCell.answerIndex === answerIndex;
            const busy = Boolean(
              busyAnswerKeys[key] || savingQuestionIds[entry.question.id],
            );
            return (
              <div className="summary-answer-row" key={key}>
                <div style={{ flex: 1, minWidth: 120 }}>
                  <InlineTextEditor
                    value={answer.answer}
                    editing={isEditing}
                    disabled={!canEdit || busy}
                    saving={Boolean(savingQuestionIds[entry.question.id])}
                    onStart={() =>
                      setEditingCell({
                        questionId: entry.question.id,
                        kind: "answer",
                        answerIndex,
                      })
                    }
                    onCancel={() => setEditingCell(null)}
                    onSave={(value) =>
                      saveAnswerText(entry, answerIndex, value)
                    }
                  />
                </div>
              </div>
            );
          })}
          {canEdit ? (
            <Button
              type="dashed"
              size="small"
              icon={<PlusOutlined />}
              disabled={Boolean(savingQuestionIds[entry.question.id])}
              onClick={() => void handleAddAnswer(entry)}
            >
              Добавить вариант ответа
            </Button>
          ) : null}
        </Space>
      ),
    },
    {
      title: "Корректность",
      key: "correctness",
      className: "summary-correctness-cell",
      width: 140,
      render: (_, entry) => (
        <Space direction="vertical" style={{ width: "100%" }} size={4}>
          {entry.question.answers.map((answer, answerIndex) => {
            const key = cellKey(entry.question.id, "answer", answerIndex);
            const busy = Boolean(
              busyAnswerKeys[key] || savingQuestionIds[entry.question.id],
            );
            return (
              <div className="summary-correctness-row" key={key}>
                {canEdit ? (
                  <Space size={4} align="center">
                    <Checkbox
                      checked={answer.correct}
                      disabled={busy}
                      onChange={(event) => {
                        void handleToggleCorrect(
                          entry,
                          answerIndex,
                          event.target.checked,
                        );
                      }}
                    />
                    {busyAnswerKeys[key] ? <Spin size="small" /> : null}
                    {savedAnswerKeys[key] ? (
                      <CheckOutlined style={{ color: "#52c41a" }} />
                    ) : null}
                  </Space>
                ) : answer.correct ? (
                  <CheckOutlined
                    className="summary-print-check-icon"
                    aria-label="Правильный ответ"
                    style={{ color: "#000", fontSize: 18 }}
                  />
                ) : (
                  <CloseOutlined
                    className="summary-print-cross-icon"
                    aria-label="Неправильный ответ"
                    style={{ color: "#000", fontSize: 16 }}
                  />
                )}
              </div>
            );
          })}
        </Space>
      ),
    },
    ...(canEdit
      ? [
          {
            title: "Действия",
            key: "answerActions",
            width: 70,
            render: (_: unknown, entry: SummaryQuestionEntry) => (
              <Space direction="vertical" style={{ width: "100%" }} size={4}>
                {entry.question.answers.map((_, answerIndex) => {
                  const key = cellKey(entry.question.id, "answer", answerIndex);
                  const busy = Boolean(
                    busyAnswerKeys[key] || savingQuestionIds[entry.question.id],
                  );
                  return (
                    <div className="summary-action-row" key={key}>
                      <Button
                        type="text"
                        danger
                        size="small"
                        icon={<DeleteOutlined />}
                        disabled={busy}
                        aria-label="Удалить вариант ответа"
                        onClick={() =>
                          confirmDeleteAnswer(entry, answerIndex)
                        }
                      />
                    </div>
                  );
                })}
              </Space>
            ),
          },
        ]
      : []),
  ];

  if (!id) {
    return null;
  }

  return (
    <div
      className={
        viewMode === "print"
          ? "page-container summary-page summary-print-mode"
          : "page-container summary-page"
      }
    >
      <Space style={{ marginBottom: 16 }} className="no-print">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/")}>
          Назад
        </Button>
        <Button onClick={() => navigate(`/ontologies/${id}`)}>
          К вопросам
        </Button>
      </Space>

      <div style={{ marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          {ontology
            ? `Сводная таблица: ${ontology.label || ontology.name}`
            : "Сводная таблица"}
        </Typography.Title>
      </div>

      {error ? (
        <Alert
          type="error"
          showIcon
          message={error}
          className="no-print"
          style={{ marginBottom: 16 }}
        />
      ) : null}

      <Card>
        {loading ? (
          <Space style={{ width: "100%", justifyContent: "center", padding: 32 }}>
            <Spin />
          </Space>
        ) : (
          <>
            <Row
              justify="space-between"
              align="middle"
              gutter={[12, 12]}
              className="no-print"
              style={{ marginBottom: 12 }}
            >
              <Col>
                <Segmented<ViewMode>
                  value={viewMode}
                  onChange={handleModeChange}
                  options={[
                    { label: "Режим редактирования", value: "edit" },
                    { label: "Режим печати", value: "print" },
                  ]}
                />
              </Col>
              <Col>
                <Space align="center" wrap>
                  <Button icon={<PrinterOutlined />} onClick={handlePrint}>
                    Печать
                  </Button>
                  <Typography.Text type="secondary">
                    Установите ориентацию горизонтально
                  </Typography.Text>
                </Space>
              </Col>
            </Row>
            <Tabs
              items={[
                {
                  key: "elements",
                  label: "Элементы курса",
                  children: (
                    <Table<SummaryElementEntry>
                      rowKey={(entry) => entry.element.id}
                      columns={elementColumns}
                      dataSource={elements}
                      pagination={false}
                      scroll={{ x: 900 }}
                    />
                  ),
                },
                {
                  key: "questions",
                  label: "Вопросы",
                  children: (
                    <Table<SummaryQuestionEntry>
                      rowKey={(entry) => entry.question.id}
                      className="summary-questions-table"
                      columns={questionColumns}
                      dataSource={questions}
                      pagination={false}
                      scroll={{ x: 1000 }}
                    />
                  ),
                },
              ]}
            />
          </>
        )}
      </Card>

      <QuestionFormModal
        open={Boolean(modalEntry)}
        mode="edit"
        question={modalEntry?.question}
        loading={modalSaving}
        onCancel={() => setModalQuestionId(null)}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}

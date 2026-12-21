import { useEffect } from "react";
import {
  Button,
  Checkbox,
  Form,
  Input,
  InputNumber,
  Modal,
  Space,
} from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { Question, QuestionPayload } from "../types/api";

interface FormAnswer {
  answer?: string;
  correct?: boolean;
}

interface FormValues {
  question: string;
  difficulty: number;
  answers: FormAnswer[];
}

interface Props {
  open: boolean;
  mode: "create" | "edit";
  question?: Question | null;
  loading: boolean;
  onCancel: () => void;
  onSubmit: (payload: QuestionPayload) => Promise<void> | void;
}

const DEFAULT_ANSWERS: FormAnswer[] = [
  { answer: "", correct: true },
  { answer: "", correct: false },
];

export default function QuestionFormModal({
  open,
  mode,
  question,
  loading,
  onCancel,
  onSubmit,
}: Props) {
  const [form] = Form.useForm<FormValues>();

  useEffect(() => {
    if (!open) {
      return;
    }
    if (mode === "edit" && question) {
      form.setFieldsValue({
        question: question.question,
        difficulty: question.difficulty,
        answers: question.answers.length
          ? question.answers.map((item) => ({
              answer: item.answer,
              correct: item.correct,
            }))
          : DEFAULT_ANSWERS,
      });
      return;
    }
    form.setFieldsValue({
      question: "",
      difficulty: 1,
      answers: DEFAULT_ANSWERS.map((item) => ({ ...item })),
    });
  }, [open, mode, question, form]);

  return (
    <Modal
      open={open}
      title={mode === "edit" ? "Редактировать вопрос" : "Создать вопрос"}
      okText={mode === "edit" ? "Сохранить" : "Создать"}
      cancelText="Отмена"
      width={720}
      confirmLoading={loading}
      onCancel={onCancel}
      onOk={() => form.submit()}
      forceRender
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={async (values) => {
          await onSubmit({
            question: values.question.trim(),
            difficulty: values.difficulty,
            answers: values.answers.map((item) => ({
              answer: (item.answer ?? "").trim(),
              correct: Boolean(item.correct),
            })),
          });
        }}
      >
        <Form.Item
          name="question"
          label="Текст вопроса"
          rules={[
            { required: true, whitespace: true, message: "Введите текст вопроса" },
          ]}
        >
          <Input.TextArea rows={3} placeholder="Введите текст вопроса" />
        </Form.Item>
        <Form.Item
          name="difficulty"
          label="Сложность"
          rules={[{ required: true, message: "Укажите сложность" }]}
        >
          <InputNumber min={1} max={3} step={1} precision={0} style={{ width: 140 }} />
        </Form.Item>
        <Form.Item label="Варианты ответа">
          <Form.List
            name="answers"
            rules={[
              {
                validator: async (_, answers: FormAnswer[] | undefined) => {
                  const list = answers ?? [];
                  if (list.length < 2) {
                    throw new Error("Требуется не менее двух вариантов ответа");
                  }
                  if (
                    list.some(
                      (item) => !item?.answer || !String(item.answer).trim(),
                    )
                  ) {
                    throw new Error("Текст каждого ответа не должен быть пустым");
                  }
                  const correctCount = list.filter((item) => Boolean(item?.correct)).length;
                  if (correctCount === 0) {
                    throw new Error("Нужен минимум один правильный ответ");
                  }
                  if (correctCount === list.length) {
                    throw new Error("Нужен минимум один неправильный ответ");
                  }
                },
              },
            ]}
          >
            {(fields, { add, remove }, { errors }) => (
              <Space direction="vertical" style={{ width: "100%" }}>
                {fields.map((field) => (
                  <Space key={field.key} align="baseline" style={{ width: "100%" }}>
                    <Form.Item
                      {...field}
                      name={[field.name, "answer"]}
                      rules={[
                        {
                          required: true,
                          whitespace: true,
                          message: "Введите текст ответа",
                        },
                      ]}
                      style={{ flex: 1, marginBottom: 8, minWidth: 360 }}
                    >
                      <Input placeholder="Текст ответа" />
                    </Form.Item>
                    <Form.Item
                      {...field}
                      name={[field.name, "correct"]}
                      valuePropName="checked"
                      style={{ marginBottom: 8 }}
                    >
                      <Checkbox>Правильный</Checkbox>
                    </Form.Item>
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      disabled={fields.length <= 2}
                      onClick={() => remove(field.name)}
                    />
                  </Space>
                ))}
                <Form.Item style={{ marginBottom: 0 }}>
                  <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    onClick={() => add({ answer: "", correct: false })}
                    block
                  >
                    Добавить вариант ответа
                  </Button>
                </Form.Item>
                <Form.ErrorList errors={errors} />
              </Space>
            )}
          </Form.List>
        </Form.Item>
      </Form>
    </Modal>
  );
}

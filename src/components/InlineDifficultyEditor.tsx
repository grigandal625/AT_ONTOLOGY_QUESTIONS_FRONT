import { useState } from "react";
import { Input, Space, Spin } from "antd";
import { CheckOutlined, CloseOutlined } from "@ant-design/icons";

interface InputProps {
  initialValue: number;
  saving: boolean;
  onCancel: () => void;
  onSave: (value: number) => Promise<void>;
}

function DifficultyInput({ initialValue, saving, onCancel, onSave }: InputProps) {
  const [draft, setDraft] = useState(String(initialValue));
  const parsed = Number(draft);
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= 3;

  const confirm = async () => {
    if (!valid || saving) {
      return;
    }
    await onSave(parsed);
  };

  return (
    <Input
      size="small"
      value={draft}
      autoFocus
      disabled={saving}
      inputMode="numeric"
      style={{ width: 90 }}
      onChange={(event) => setDraft(event.target.value.replace(/[^\d]/g, ""))}
      onPressEnter={() => void confirm()}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          onCancel();
        }
      }}
      suffix={
        saving ? (
          <Spin size="small" />
        ) : (
          <Space size={4}>
            <CheckOutlined
              role="button"
              aria-label="Подтвердить"
              style={{
                cursor: valid ? "pointer" : "not-allowed",
                color: valid ? "#52c41a" : "#bfbfbf",
              }}
              onClick={() => void confirm()}
            />
            <CloseOutlined
              role="button"
              aria-label="Отменить"
              style={{ cursor: "pointer", color: "#ff4d4f" }}
              onClick={onCancel}
            />
          </Space>
        )
      }
    />
  );
}

interface Props {
  value: number;
  editing: boolean;
  disabled: boolean;
  saving: boolean;
  onStart: () => void;
  onCancel: () => void;
  onSave: (value: number) => Promise<void>;
}

export default function InlineDifficultyEditor({
  value,
  editing,
  disabled,
  saving,
  onStart,
  onCancel,
  onSave,
}: Props) {
  if (!editing) {
    return (
      <span
        className={disabled ? "inline-editable-text" : "inline-editable-text editable"}
        onDoubleClick={() => {
          if (!disabled) {
            onStart();
          }
        }}
        title={disabled ? undefined : "Двойной клик для редактирования"}
      >
        {value}
      </span>
    );
  }

  return (
    <DifficultyInput
      initialValue={value}
      saving={saving}
      onCancel={onCancel}
      onSave={onSave}
    />
  );
}

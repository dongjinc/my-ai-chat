"use client";

import { colors } from "./constants";

interface ChatDialogsProps {
  deleteDialogOpen: boolean;
  editingId: string | null;
  editTitle: string;
  onCloseDeleteDialog: () => void;
  onConfirmDelete: () => void;
  onCloseEditDialog: () => void;
  onSaveTitle: () => void;
  onEditTitleChange: (value: string) => void;
}

export function ChatDialogs({
  deleteDialogOpen,
  editingId,
  editTitle,
  onCloseDeleteDialog,
  onConfirmDelete,
  onCloseEditDialog,
  onSaveTitle,
  onEditTitleChange,
}: ChatDialogsProps) {
  return (
    <>
      {/* Delete Dialog */}
      {deleteDialogOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div
            className="rounded-2xl p-6 w-full max-w-sm"
            style={{ backgroundColor: colors["surface-container-lowest"] }}
          >
            <h3
              className="text-lg font-bold mb-2"
              style={{ color: colors["on-surface"] }}
            >
              确认删除
            </h3>
            <p
              className="text-sm mb-6"
              style={{ color: colors["on-surface-variant"] }}
            >
              确定要删除这个会话吗？此操作无法撤销。
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={onCloseDeleteDialog}
                className="px-4 py-2 rounded-full text-sm font-medium transition-colors hover:bg-black/5"
                style={{ color: colors["on-surface-variant"] }}
              >
                取消
              </button>
              <button
                onClick={onConfirmDelete}
                className="px-4 py-2 rounded-full text-sm font-medium text-white transition-colors hover:opacity-90"
                style={{ backgroundColor: colors.error }}
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Title Dialog */}
      {editingId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div
            className="rounded-2xl p-6 w-full max-w-sm"
            style={{ backgroundColor: colors["surface-container-lowest"] }}
          >
            <h3
              className="text-lg font-bold mb-4"
              style={{ color: colors["on-surface"] }}
            >
              编辑会话名称
            </h3>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => onEditTitleChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSaveTitle();
                if (e.key === "Escape") onCloseEditDialog();
              }}
              className="w-full px-4 py-3 rounded-xl border outline-none focus:border-[#4a40e0] transition-colors mb-4"
              style={{
                backgroundColor: colors["surface-container-low"],
                borderColor: colors["outline-variant"],
                color: colors["on-surface"],
              }}
              placeholder="输入会话名称"
              autoFocus
            />
            <div className="flex gap-3 justify-end">
              <button
                onClick={onCloseEditDialog}
                className="px-4 py-2 rounded-full text-sm font-medium transition-colors hover:bg-black/5"
                style={{ color: colors["on-surface-variant"] }}
              >
                取消
              </button>
              <button
                onClick={onSaveTitle}
                className="px-4 py-2 rounded-full text-sm font-medium text-white transition-colors hover:opacity-90"
                style={{ backgroundColor: colors.primary }}
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

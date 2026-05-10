"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Undo2, RotateCcw, Lock } from "lucide-react";
import {
  saveEditedPhoto,
  type PhotoEditOperation,
} from "../server/photo-edit-actions";

interface PhotoEditorProps {
  imageUrl: string;
  onSave: (newUrl: string) => void;
  isPremium?: boolean;
}

type FilterName = "grayscale" | "sepia" | "blur" | "sharpen";

/**
 * CSS filter / transform 文字列を operations 配列から生成。プレビューは即時に
 * 見える。blur の強度は sigma(≒0.3..50) を CSS px に直読みで近似。
 * sharpen は CSS に完全等価がないため contrast + saturate 強調で近似表示。
 */
function buildPreviewStyle(operations: PhotoEditOperation[]): React.CSSProperties {
  const filters: string[] = [];
  let rotate = 0;

  for (const op of operations) {
    if (op.kind === "filter") {
      switch (op.name) {
        case "grayscale":
          filters.push("grayscale(100%)");
          break;
        case "sepia":
          filters.push("sepia(100%)");
          break;
        case "blur":
          filters.push(`blur(${Math.min(50, Math.max(0.3, op.strength ?? 5))}px)`);
          break;
        case "sharpen":
          // CSS に sharpen 相当は無いので近似（コントラスト強調）
          filters.push("contrast(1.15) saturate(1.15)");
          break;
      }
    } else if (op.kind === "rotate") {
      rotate = (rotate + op.angle) % 360;
    }
  }

  return {
    filter: filters.length > 0 ? filters.join(" ") : undefined,
    transform: rotate !== 0 ? `rotate(${rotate}deg)` : undefined,
    transformOrigin: "center",
  };
}

export function PhotoEditor({ imageUrl, onSave, isPremium = false }: PhotoEditorProps) {
  const [operations, setOperations] = useState<PhotoEditOperation[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const previewStyle = useMemo(() => buildPreviewStyle(operations), [operations]);
  const isDirty = operations.length > 0;

  const addFilter = (name: FilterName) => {
    setOperations((prev) => [...prev, { kind: "filter", name }]);
  };

  const addRotate = (angle: number) => {
    setOperations((prev) => [...prev, { kind: "rotate", angle }]);
  };

  const undo = () => {
    setOperations((prev) => prev.slice(0, -1));
  };

  const reset = () => {
    setOperations([]);
  };

  const handleSave = async () => {
    if (!isDirty) {
      onSave(imageUrl);
      toast.success("変更なしで完了");
      return;
    }

    setIsSaving(true);
    try {
      const result = await saveEditedPhoto(imageUrl, operations);
      if (result.success && result.data) {
        onSave(result.data.url);
        setOperations([]);
        toast.success("編集を保存しました");
      } else {
        toast.error(!result.success ? result.error.message : "保存に失敗しました");
      }
    } catch {
      toast.error("エラーが発生しました");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Premium ロック表示 */}
      {!isPremium && (
        <div className="rounded-lg border bg-muted/50 p-6 flex flex-col items-center text-center gap-3">
          <Lock className="h-8 w-8 text-muted-foreground" />
          <div>
            <p className="font-semibold">Premiumプランで利用可能</p>
            <p className="text-sm text-muted-foreground mt-1">
              写真編集（フィルター・回転）はPremiumプラン専用の機能です。
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/settings/billing">プランをアップグレード</Link>
          </Button>
        </div>
      )}

      {/* Preview — 実際のサーバ画像ではなく元画像を CSS 加工してリアルタイム表示 */}
      <div className={`relative aspect-video w-full overflow-hidden rounded-lg bg-gray-100 ${!isPremium ? "opacity-40 pointer-events-none" : ""}`}>
        <Image
          src={imageUrl}
          alt="編集プレビュー"
          fill
          className="object-contain transition-[filter,transform] duration-150"
          style={previewStyle}
          unoptimized
        />
      </div>

      {/* Operation stack 表示 */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground min-h-[1.5rem]">
        <span>適用中の操作:</span>
        {operations.length === 0 ? (
          <span className="italic">なし</span>
        ) : (
          operations.map((op, i) => (
            <span
              key={i}
              className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-secondary-foreground"
            >
              {op.kind === "filter"
                ? filterLabel(op.name)
                : `回転 ${op.angle}°`}
            </span>
          ))
        )}
      </div>

      <div className={`space-y-2 ${!isPremium ? "opacity-40 pointer-events-none" : ""}`}>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => addFilter("grayscale")}
            disabled={isSaving || !isPremium}
            variant="outline"
            size="sm"
          >
            グレースケール
          </Button>
          <Button
            onClick={() => addFilter("sepia")}
            disabled={isSaving}
            variant="outline"
            size="sm"
          >
            セピア
          </Button>
          <Button
            onClick={() => addFilter("blur")}
            disabled={isSaving}
            variant="outline"
            size="sm"
          >
            ぼかし
          </Button>
          <Button
            onClick={() => addFilter("sharpen")}
            disabled={isSaving}
            variant="outline"
            size="sm"
          >
            シャープ
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => addRotate(90)}
            disabled={isSaving}
            variant="outline"
            size="sm"
          >
            右回転
          </Button>
          <Button
            onClick={() => addRotate(-90)}
            disabled={isSaving}
            variant="outline"
            size="sm"
          >
            左回転
          </Button>
          <Button
            onClick={() => addRotate(180)}
            disabled={isSaving}
            variant="outline"
            size="sm"
          >
            180度回転
          </Button>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button
            onClick={undo}
            disabled={isSaving || operations.length === 0}
            variant="ghost"
          >
            <Undo2 className="mr-1 h-4 w-4" />
            取消
          </Button>
          <Button
            onClick={reset}
            disabled={isSaving || operations.length === 0}
            variant="outline"
          >
            <RotateCcw className="mr-1 h-4 w-4" />
            リセット
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "保存中..." : "保存"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function filterLabel(name: FilterName): string {
  switch (name) {
    case "grayscale":
      return "グレースケール";
    case "sepia":
      return "セピア";
    case "blur":
      return "ぼかし";
    case "sharpen":
      return "シャープ";
  }
}

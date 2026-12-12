"use client";

import { useState } from "react";

import { Toast } from "@/components/common/Toast";
import { IcDownload, IcOpenInNew } from "@/components/icons";
import { useToast } from "@/hooks/common/useToast";
import { cn } from "@/lib/utils";

interface ImageActionButtonsProps {
  imageUrl: string;
  className?: string;
}

const FALLBACK_FILE_NAME = "puzzle";

const buildFileName = (imageUrl: string, mimeType: string) => {
  const lastSegment =
    imageUrl.split("/").pop()?.split("?")[0] || FALLBACK_FILE_NAME;
  if (lastSegment.includes(".")) return lastSegment;

  // S3 키에 확장자가 없는 경우가 있어 응답의 MIME 타입으로 보완합니다.
  const subtype = mimeType.split("/")[1]?.split("+")[0];
  return subtype ? `${lastSegment}.${subtype}` : lastSegment;
};

const fetchImageFile = async (imageUrl: string): Promise<File> => {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error("이미지를 불러오지 못했습니다.");
  }

  const blob = await response.blob();
  return new File([blob], buildFileName(imageUrl, blob.type), {
    type: blob.type,
  });
};

const saveImageFile = (file: File) => {
  const objectUrl = URL.createObjectURL(file);
  const anchor = document.createElement("a");

  anchor.href = objectUrl;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  // 다운로드가 시작된 뒤에 해제해야 일부 브라우저에서 취소되지 않습니다.
  setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
};

export const ImageActionButtons = ({
  imageUrl,
  className,
}: ImageActionButtonsProps) => {
  const { toastMessage, showToast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleDownloadClick = async () => {
    if (isProcessing) return;
    setIsProcessing(true);

    try {
      saveImageFile(await fetchImageFile(imageUrl));
    } catch {
      showToast("이미지를 다운로드하지 못했어요");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleShareClick = async () => {
    if (isProcessing) return;
    setIsProcessing(true);

    try {
      const file = await fetchImageFile(imageUrl);

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }

      // 파일 공유를 지원하지 않는 환경(주로 데스크톱)에서는 링크를 복사합니다.
      await navigator.clipboard.writeText(imageUrl);
      showToast("이미지 링크가 복사되었습니다!");
    } catch (error) {
      // 사용자가 공유 시트를 닫은 경우는 오류가 아닙니다.
      if (error instanceof DOMException && error.name === "AbortError") return;
      showToast("이미지를 공유하지 못했어요");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <button
        type="button"
        onClick={handleDownloadClick}
        disabled={isProcessing}
        aria-label="이미지 다운로드"
        className="rounded-4 border-border-2 text-secondary-2 flex size-7 shrink-0 items-center justify-center border disabled:opacity-50"
      >
        <IcDownload size={20} />
      </button>
      <button
        type="button"
        onClick={handleShareClick}
        disabled={isProcessing}
        aria-label="사진 공유하기"
        className="rounded-4 border-border-2 text-secondary-2 flex size-7 shrink-0 items-center justify-center border disabled:opacity-50"
      >
        <IcOpenInNew size={20} />
      </button>

      {toastMessage && <Toast message={toastMessage} />}
    </div>
  );
};

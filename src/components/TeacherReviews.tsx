"use client";

import { createPortal } from "react-dom";
import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  getPreviewReviews,
  sortTeacherReviews,
  type ReviewerType,
  type TeacherReview,
} from "@/data/teacher-feedback";
import { IconX } from "./icons";

const PREVIEW_COUNT = 4;
const reviewerTypeLabels: Record<ReviewerType, string> = {
  student: "学生评价",
  parent: "家长评价",
  anonymous: "匿名评价",
};

function ReviewItem({
  review,
  modal = false,
}: {
  review: TeacherReview;
  modal?: boolean;
}) {
  return (
    <article className={`student-review${modal ? " student-review-modal" : ""}`}>
      <header>
        <img src={review.avatar} width={42} height={42} alt="" loading="lazy" decoding="async" />
        <div>
          <div className="review-author">
            <strong>{review.author}</strong>
            <span>{reviewerTypeLabels[review.reviewerType]}</span>
          </div>
          <time>{review.date}</time>
        </div>
      </header>
      <p>{review.content}</p>
    </article>
  );
}

export function TeacherReviews({
  teacherName,
  reviews,
}: {
  teacherName: string;
  reviews: TeacherReview[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const titleId = useId();
  const openerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const orderedReviews = sortTeacherReviews(reviews);
  const previewReviews = getPreviewReviews(orderedReviews, PREVIEW_COUNT);
  const hasMoreReviews = orderedReviews.length > previewReviews.length;

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      openerRef.current?.focus();
    };
  }, [isOpen]);

  if (!orderedReviews.length) {
    return <p className="detail-empty">暂无可公开的文字评价。</p>;
  }

  return (
    <>
      {previewReviews.length > 0 && (
        <div className="student-reviews">
          {previewReviews.map((review) => (
            <ReviewItem review={review} key={review.id} />
          ))}
        </div>
      )}

      {hasMoreReviews && (
        <button
          ref={openerRef}
          type="button"
          className="reviews-all-button"
          onClick={() => setIsOpen(true)}
        >
          查看全部 {orderedReviews.length} 条评价
        </button>
      )}

      {isOpen &&
        createPortal(
          <div
            className="reviews-modal-overlay"
            onClick={(event) =>
              event.target === event.currentTarget && setIsOpen(false)
            }
          >
            <div
              ref={dialogRef}
              className="reviews-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
            >
              <header className="reviews-modal-header">
                <div>
                  <h3 id={titleId}>{teacherName}老师的真实评价</h3>
                  <p>共 {orderedReviews.length} 条学生与家长匿名评价</p>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  className="reviews-modal-close"
                  onClick={() => setIsOpen(false)}
                  aria-label="关闭全部评价"
                >
                  <IconX width={18} height={18} />
                </button>
              </header>
              <div className="reviews-modal-list">
                {orderedReviews.map((review) => (
                  <ReviewItem review={review} key={review.id} modal />
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

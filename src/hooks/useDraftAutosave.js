import { useCallback, useEffect, useRef, useState } from "react";
import { saveDraft, getDraft, deleteDraft } from "../lib/draftStorage";

export function useDraftAutosave({
  ownerId,
  businessId = "platform",
  scope,
  recordId = "new",
  data,
  enabled = true,
  delay = 600,
}) {
  const [status, setStatus] = useState("idle");
  const [restored, setRestored] = useState(false);
  const [restoredData, setRestoredData] = useState(null);
  const [error, setError] = useState("");

  const timerRef = useRef(null);
  const latestDataRef = useRef(data);
  const saveSequenceRef = useRef(0);
  const readyRef = useRef(false);

  latestDataRef.current = data;

  const identity = `${ownerId || ""}:${businessId || "platform"}:${scope || ""}:${recordId || "new"}`;

  // Load an existing draft when this form opens.
  useEffect(() => {
    let cancelled = false;

    readyRef.current = false;
    setRestored(false);
    setRestoredData(null);
    setError("");
    setStatus("idle");

    if (!enabled || !ownerId || !scope) {
      return () => {
        cancelled = true;
      };
    }

    async function restoreDraft() {
      try {
        setStatus("loading");

        const draft = await getDraft({
          ownerId,
          businessId,
          scope,
          recordId,
        });

        if (cancelled) return;

        if (draft) {
          setRestoredData(draft.data);
          setRestored(true);
        }

        readyRef.current = true;
        setStatus(draft ? "restored" : "saved");
      } catch (err) {
        if (cancelled) return;

        setError(err?.message || "Unable to restore draft.");
        setStatus("error");
        readyRef.current = true;
      }
    }

    restoreDraft();

    return () => {
      cancelled = true;
      readyRef.current = false;
    };
  }, [identity, enabled, ownerId, businessId, scope, recordId]);

  // Automatically save changes after a short pause.
  useEffect(() => {
    if (!enabled || !ownerId || !scope || !readyRef.current) {
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    const sequence = ++saveSequenceRef.current;

    setStatus("saving");

    timerRef.current = setTimeout(async () => {
      try {
        await saveDraft({
          ownerId,
          businessId,
          scope,
          recordId,
          data: latestDataRef.current,
        });

        if (sequence === saveSequenceRef.current) {
          setStatus("saved");
          setError("");
        }
      } catch (err) {
        if (sequence === saveSequenceRef.current) {
          setStatus("error");
          setError(err?.message || "Unable to save draft.");
        }
      }
    }, delay);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [data, identity, enabled, ownerId, businessId, scope, recordId, delay]);

  // Explicitly save the latest form data immediately.
  const saveNow = useCallback(async () => {
    if (!enabled || !ownerId || !scope) {
      return false;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    const sequence = ++saveSequenceRef.current;

    try {
      setStatus("saving");

      await saveDraft({
        ownerId,
        businessId,
        scope,
        recordId,
        data: latestDataRef.current,
      });

      if (sequence === saveSequenceRef.current) {
        setStatus("saved");
        setError("");
      }

      return true;
    } catch (err) {
      setStatus("error");
      setError(err?.message || "Unable to save draft.");
      return false;
    }
  }, [enabled, ownerId, businessId, scope, recordId]);

  // Remove the draft after successful submission or explicit discard.
  const clearDraft = useCallback(async () => {
    if (!ownerId || !scope) return;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    ++saveSequenceRef.current;

    await deleteDraft({
      ownerId,
      businessId,
      scope,
      recordId,
    });

    setRestoredData(null);
    setRestored(false);
    setStatus("saved");
    setError("");
  }, [ownerId, businessId, scope, recordId]);

  // Best-effort save when the page becomes hidden.
  useEffect(() => {
    if (!enabled || !ownerId || !scope) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        saveNow();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled, ownerId, scope, saveNow]);

  return {
    status,
    error,
    restored,
    restoredData,
    saveNow,
    clearDraft,
  };
}

import { useQueryClient } from "@tanstack/react-query";
import { valuesForFace } from "@workspace/shared/arrows";
import { readCorrectionRequest } from "@workspace/shared/corrections";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { toast } from "sonner-native";

import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";

import { correctableArrows } from "./correction-arrows";
import {
  requestsKey,
  sendCorrectionRequest,
  useCorrectionRequests,
} from "./use-correction-requests";
import type { RoundCard } from "./use-scorecard";

const STATUS_TEXT = {
  approved: "Approved",
  pending: "Waiting for an admin",
  rejected: "Rejected",
} as const;

const isRequestStatus = (value: string): value is keyof typeof STATUS_TEXT =>
  Object.hasOwn(STATUS_TEXT, value);

/** Asks an admin to change a score after the session is submitted (§10). */
export const CorrectionRequestSheet = ({
  cards,
  onClose,
  open,
  sessionId,
}: {
  cards: readonly RoundCard[];
  onClose: () => void;
  open: boolean;
  sessionId: string;
}) => {
  const queryClient = useQueryClient();
  const arrows = correctableArrows(cards);
  const [arrowId, setArrowId] = useState<string | undefined>();
  const [proposed, setProposed] = useState<string | undefined>();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | undefined>();
  const { data: requests = [] } = useCorrectionRequests(sessionId, open);
  const chosen = arrows.find((arrow) => arrow.id === arrowId);

  const send = async () => {
    if (!chosen || proposed === undefined) {
      setProblem("Choose an arrow and its correct score.");
      return;
    }
    const read = readCorrectionRequest({
      currentValue: chosen.value,
      lowestScore: chosen.lowestScore,
      proposedValue: proposed,
      reason,
    });
    if (!read.ok) {
      setProblem(read.error);
      return;
    }
    setBusy(true);
    setProblem(undefined);
    try {
      await sendCorrectionRequest({
        arrowId: chosen.id,
        proposedValue: read.request.proposedValue,
        reason: read.request.reason,
        sessionId,
      });
      await queryClient.invalidateQueries({ queryKey: requestsKey(sessionId) });
      toast.success("Request sent to an admin.");
      setArrowId(undefined);
      setProposed(undefined);
      setReason("");
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Could not send.");
    }
    setBusy(false);
  };

  return (
    <Sheet onClose={onClose} open={open} title="Request a correction">
      <ScrollView contentContainerClassName="gap-4 p-4">
        {requests.length > 0 ? (
          <View className="gap-1">
            <Text variant="section">Your requests</Text>
            {requests.map((request) => (
              <Text key={request.id} variant="small">
                {request.proposed_value} ·{" "}
                {isRequestStatus(request.status)
                  ? STATUS_TEXT[request.status]
                  : request.status}
                {request.decision_note ? ` · ${request.decision_note}` : ""}
              </Text>
            ))}
          </View>
        ) : null}
        <Text variant="section">Which arrow?</Text>
        <View className="flex-row flex-wrap gap-2">
          {arrows.map((arrow) => (
            <Button
              aria-label={`${arrow.label}, scored ${arrow.value}`}
              aria-selected={arrow.id === arrowId}
              key={arrow.id}
              onPress={() => {
                setArrowId(arrow.id);
                setProposed(undefined);
              }}
              size="sm"
              variant={arrow.id === arrowId ? "default" : "outline"}
            >
              <Text>
                {arrow.label} · {arrow.value}
              </Text>
            </Button>
          ))}
        </View>
        {chosen ? (
          <>
            <Text variant="section">Correct score</Text>
            <View className="flex-row flex-wrap gap-2">
              {valuesForFace(chosen.lowestScore).map((value) => (
                <Button
                  aria-label={`Score ${value}`}
                  aria-selected={value === proposed}
                  key={value}
                  onPress={() => setProposed(value)}
                  size="sm"
                  variant={value === proposed ? "default" : "outline"}
                >
                  <Text>{value}</Text>
                </Button>
              ))}
            </View>
          </>
        ) : null}
        <Input
          aria-label="Reason for the correction"
          maxLength={500}
          onChangeText={setReason}
          placeholder="Why should it change?"
          value={reason}
        />
        {problem ? (
          <Text role="alert" variant="error">
            {problem}
          </Text>
        ) : null}
        <Button
          aria-busy={busy}
          className="h-12"
          disabled={busy}
          onPress={send}
        >
          <Text>Send request</Text>
        </Button>
      </ScrollView>
    </Sheet>
  );
};

/** The Request a correction button and its sheet, for a submitted session. */
export const CorrectionRequestButton = ({
  cards,
  sessionId,
}: {
  cards: readonly RoundCard[];
  sessionId: string;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onPress={() => setOpen(true)} variant="outline">
        <Text>Request a correction</Text>
      </Button>
      <CorrectionRequestSheet
        cards={cards}
        onClose={() => setOpen(false)}
        open={open}
        sessionId={sessionId}
      />
    </>
  );
};

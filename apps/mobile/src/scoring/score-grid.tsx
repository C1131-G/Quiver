import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import type { EndRow } from "@workspace/shared/scorecard";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { withUniwind } from "uniwind";

import { Sheet } from "@/components/sheet";
import { Text, TextClassContext } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { zoneOf } from "./zones";

const ChevronIcon = withUniwind(ChevronRight);
const ChevronBackIcon = withUniwind(ChevronLeft);

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, EndRow>();

const ArrowCell = ({ value }: { value: string | null }) => {
  if (value === null) {
    return (
      <View className="border-border aspect-square w-full max-w-9 border border-dashed" />
    );
  }
  const zone = zoneOf(value);
  return (
    <View
      className={cn(
        "aspect-square w-full max-w-9 items-center justify-center",
        zone.background,
        zone.edge
      )}
    >
      <TextClassContext value={zone.text}>
        <Text variant="cell">{value}</Text>
      </TextClassContext>
    </View>
  );
};

const CountCell = ({ row, value }: { row: EndRow; value: number }) =>
  row.shot > 0 ? <Text variant="muted">{value}</Text> : null;

const TotalCell = ({ row, value }: { row: EndRow; value: number }) =>
  row.shot > 0 ? <Text variant="cell">{value}</Text> : null;

/** Header and body cells share a width per column, so they line up. */
const widthOf = (columnId: string) => {
  if (columnId === "endNo") {
    return "w-6";
  }
  if (columnId.startsWith("arrow-")) {
    return "flex-1 items-center";
  }
  if (columnId === "tenPlusXCount") {
    return "w-7 items-center";
  }
  if (columnId === "xCount") {
    return "w-5 items-center";
  }
  if (columnId === "endTotal") {
    return "w-8 items-end";
  }
  return "w-10 items-end";
};

/** End, one column per arrow, the end's golds, then end and running totals. */
const columnsFor = (arrowsPerEnd: number) =>
  helper.columns([
    helper.accessor("endNo", {
      cell: ({ getValue }) => <Text variant="muted">{getValue()}</Text>,
      header: "End",
    }),
    ...Array.from({ length: arrowsPerEnd }, (_arrow, index) =>
      helper.display({
        cell: ({ row }) => (
          <ArrowCell value={row.original.values[index] ?? null} />
        ),
        header: String(index + 1),
        id: `arrow-${index + 1}`,
      })
    ),
    helper.accessor("tenPlusXCount", {
      cell: ({ getValue, row }) => (
        <CountCell row={row.original} value={getValue()} />
      ),
      header: "10+X",
    }),
    helper.accessor("xCount", {
      cell: ({ getValue, row }) => (
        <CountCell row={row.original} value={getValue()} />
      ),
      header: "X",
    }),
    helper.accessor("endTotal", {
      cell: ({ getValue, row }) => (
        <TotalCell row={row.original} value={getValue()} />
      ),
      header: "End",
    }),
    helper.accessor("roundTotal", {
      cell: ({ getValue, row }) => (
        <TotalCell row={row.original} value={getValue()} />
      ),
      header: "Total",
    }),
  ]);

const useScoreTable = (arrowsPerEnd: number, rows: EndRow[]) => {
  const columns = useMemo(() => columnsFor(arrowsPerEnd), [arrowsPerEnd]);
  return useTable({ columns, data: rows, features });
};

type ScoreTable = ReturnType<typeof useScoreTable>;

const HeaderRow = ({ table }: { table: ScoreTable }) =>
  table.getHeaderGroups().map((group) => (
    <View
      className="border-border bg-muted flex-row items-center gap-0.5 border-b px-2 py-1"
      key={group.id}
      role="row"
    >
      {group.headers.map((header) => (
        <View
          className={widthOf(header.column.id)}
          key={header.id}
          role="columnheader"
        >
          <Text variant="stat">
            <table.FlexRender header={header} />
          </Text>
        </View>
      ))}
    </View>
  ));

const BodyRows = ({
  onSelectEnd,
  rows,
  table,
  targetEndNo,
}: {
  onSelectEnd: (endNo: number) => void;
  rows: ReturnType<ScoreTable["getRowModel"]>["rows"];
  table: ScoreTable;
  targetEndNo: number | null;
}) =>
  rows.map((row) => {
    const { endNo } = row.original;
    const isTarget = endNo === targetEndNo;
    return (
      <Pressable
        aria-label={`End ${endNo}`}
        aria-selected={isTarget}
        className={cn(
          "border-border flex-row items-center gap-0.5 border-b px-2 py-1",
          isTarget ? "bg-primary/10" : "active:bg-muted"
        )}
        key={row.id}
        onPress={() => onSelectEnd(endNo)}
        role="row"
      >
        {row.getAllCells().map((cell) => (
          <View className={widthOf(cell.column.id)} key={cell.id} role="cell">
            <table.FlexRender cell={cell} />
          </View>
        ))}
      </Pressable>
    );
  });

const StepButton = ({
  disabled,
  label,
  onPress,
  children,
}: {
  children: React.ReactNode;
  disabled: boolean;
  label: string;
  onPress: () => void;
}) => (
  <Pressable
    aria-label={label}
    className={cn(
      "border-border active:bg-muted h-11 w-11 items-center justify-center border",
      disabled && "opacity-30"
    )}
    disabled={disabled}
    onPress={onPress}
    role="button"
  >
    {children}
  </Pressable>
);

/**
 * One end at a time: the end being scored, with arrows to step to the end
 * before or after and a link to every end in a sheet.
 */
export const ScoreGrid = ({
  arrowsPerEnd,
  onSelectEnd,
  rows,
  targetEndNo,
}: {
  arrowsPerEnd: number;
  onSelectEnd: (endNo: number) => void;
  rows: EndRow[];
  targetEndNo: number | null;
}) => {
  const table = useScoreTable(arrowsPerEnd, rows);
  const [allOpen, setAllOpen] = useState(false);
  const allRows = table.getRowModel().rows;
  const foundIndex = rows.findIndex((row) => row.endNo === targetEndNo);
  const index = foundIndex === -1 ? rows.length - 1 : foundIndex;
  const previous = rows[index - 1];
  const next = rows[index + 1];
  const current = allRows[index];

  return (
    <View
      aria-label="Scorecard"
      className="border-foreground/10 bg-card border"
      role="table"
    >
      <View className="border-border flex-row items-center justify-between gap-2 border-b p-1">
        <StepButton
          disabled={!previous}
          label="Previous end"
          onPress={() => previous && onSelectEnd(previous.endNo)}
        >
          <ChevronBackIcon colorClassName="accent-foreground" size={20} />
        </StepButton>
        <Pressable
          aria-label="Show all ends"
          className="min-h-11 flex-1 items-center justify-center"
          onPress={() => setAllOpen(true)}
          role="button"
        >
          <Text variant="large">
            End {current?.original.endNo ?? 0} of {rows.length}
          </Text>
          <Text variant="muted">View all ends</Text>
        </Pressable>
        <StepButton
          disabled={!next}
          label="Next end"
          onPress={() => next && onSelectEnd(next.endNo)}
        >
          <ChevronIcon colorClassName="accent-foreground" size={20} />
        </StepButton>
      </View>
      <HeaderRow table={table} />
      {current ? (
        <BodyRows
          onSelectEnd={onSelectEnd}
          rows={[current]}
          table={table}
          targetEndNo={targetEndNo}
        />
      ) : null}
      <Sheet onClose={() => setAllOpen(false)} open={allOpen} title="All ends">
        <ScrollView
          contentContainerClassName="p-3"
          contentInsetAdjustmentBehavior="automatic"
        >
          <View className="border-foreground/10 bg-card border">
            <HeaderRow table={table} />
            <BodyRows
              onSelectEnd={(endNo) => {
                onSelectEnd(endNo);
                setAllOpen(false);
              }}
              rows={allRows}
              table={table}
              targetEndNo={targetEndNo}
            />
          </View>
        </ScrollView>
      </Sheet>
    </View>
  );
};

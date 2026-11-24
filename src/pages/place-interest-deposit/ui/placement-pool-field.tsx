import React from "react";
import type { BlendPair } from "@/shared/config/blend-placement";

export function PlacementPoolField(input: {
  pairs: BlendPair[];
  selectedPool: BlendPair | undefined;
  poolLabel: string;
  chooseLabel: string;
  onChoose: (blendPool: string) => void;
}) {
  return (
    <>
      {input.pairs.length > 1 ? (
        <PoolChoices
          pairs={input.pairs}
          selectedPool={input.selectedPool?.blendPool}
          chooseLabel={input.chooseLabel}
          onChoose={input.onChoose}
        />
      ) : undefined}
      {input.selectedPool ? (
        <SelectedPool
          pool={input.selectedPool.blendPool}
          label={input.poolLabel}
        />
      ) : undefined}
    </>
  );
}

function PoolChoices(input: {
  pairs: BlendPair[];
  selectedPool: string | undefined;
  chooseLabel: string;
  onChoose: (blendPool: string) => void;
}) {
  return (
    <fieldset data-testid="blend-pool-choices">
      <legend>{input.chooseLabel}</legend>
      {input.pairs.map((pair) => (
        <PoolChoice
          key={pair.blendPool}
          pair={pair}
          selected={input.selectedPool === pair.blendPool}
          onChoose={input.onChoose}
        />
      ))}
    </fieldset>
  );
}

function PoolChoice(input: {
  pair: BlendPair;
  selected: boolean;
  onChoose: (blendPool: string) => void;
}) {
  return (
    <label>
      <input
        type="radio"
        name="blend-pool"
        data-testid="blend-pool-choice"
        data-pool={input.pair.blendPool}
        checked={input.selected}
        onChange={() => {
          input.onChoose(input.pair.blendPool);
        }}
      />
      {input.pair.blendPool}
    </label>
  );
}

function SelectedPool(input: { pool: string; label: string }) {
  return (
    <p data-testid="blend-pool" data-pool={input.pool} data-selected="true">
      {input.label}: {input.pool}
    </p>
  );
}

import type { ReactNode } from "react";
import Stage from "./Stage";
import TallSilk from "./TallSilk";

function Cell({ n, unit, title, text, tint, warm }: { n: ReactNode; unit?: string; title: string; text: string; tint?: boolean; warm?: boolean }) {
  return (
    <div className={tint ? "cell tint" : "cell"}>
      <div className={warm ? "n warm" : "n"}>
        {n}
        {unit && <i>{unit}</i>}
      </div>
      <div>
        <b>{title}</b>
        <small>{text}</small>
      </div>
    </div>
  );
}

export default function Stats() {
  return (
    <Stage h={1060} mh={1737} id="ecoStage" className="stack-next stack-card" artClassName="stats-art">
      <div className="eb2">What Leogix changes</div>
      <h2 className="mt-[22px] text-center text-[52px] leading-[1.08] font-medium tracking-[-0.03em] max-md:mt-[19.5px] max-md:text-[34px] max-md:leading-[37px]">
        One ecosystem,
        <br />
        <span className="text-mute">always getting smarter.</span>
      </h2>
      <p className="sub mt-[18px] max-w-[520px] text-center text-[16px] max-md:mt-[17.5px] max-md:max-w-[340px] max-md:text-[15px] max-md:leading-[23px]">
        Every Leogix product learns, shares and improves together, so the whole ecosystem grows wiser with every use.
      </p>

      <div className="bento">
        <Cell n="R" unit="I" title="Real Intelligence" text="Understands context and intent the way people do, not just keywords." />
        <div className="cell tall">
          <TallSilk />
          <div>
            <div className="n">
              1<i>&nbsp;mind</i>
            </div>
            <div className="cap">One intelligence across everything</div>
          </div>
          <p>Every product thinks with the same Leogix brain, so knowledge never sits in silos.</p>
        </div>
        <Cell n="3+" unit={" products"} title="One growing family" text="Sales, Ask and Support today, with more on the way." />
        <Cell n="0" unit={" silos"} title="Everything connected" text="Knowledge and context flow freely across every Leogix product." tint />
        <Cell warm n={<span className="sym">∞</span>} unit={" learning"} title="Smarter every day" text="What one product learns, every product knows." />
      </div>
    </Stage>
  );
}

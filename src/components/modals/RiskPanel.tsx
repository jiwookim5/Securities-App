"use client";

import { AlertTriangle, ShieldCheck } from "lucide-react";
import { ModalFrame } from "@/components/modals/ModalFrame";
import { ModalMetric, ModalMetricGrid, ModalNotice, ModalSection } from "@/components/modals/ModalPrimitives";
import { Badge } from "@/components/ui/Badge";
import { findStockBySymbol } from "@/features/stocks/stockLookup";
import { riskLabel } from "@/lib/format";
import { useDemoStore } from "@/lib/demoStore";

export function RiskPanel({ symbol }: { symbol: string }) {
  const { state } = useDemoStore();
  const stock = findStockBySymbol(state.stocks, symbol);

  if (!stock) return null;

  const risks = [
    {
      title: "가격 변동성",
      body:
        stock.volatilityScore > 70
          ? "단기 가격 변동성이 높습니다. 진입 가격을 한 번에 정하기보다 분할 접근이 더 적합합니다."
          : "가격 변동성은 관리 가능한 수준입니다. 다만 시장 급변 시 손절 기준은 필요합니다.",
      tone: stock.volatilityScore > 70 ? "red" : "green",
    },
    {
      title: "뉴스 민감도",
      body:
        stock.newsMomentumScore > 75
          ? "뉴스와 테마에 따른 가격 반응이 클 수 있습니다. 호재가 빠르게 소진되는지 확인해야 합니다."
          : "뉴스 민감도는 과도하지 않습니다. 가격보다 실적과 업황 변화를 함께 봅니다.",
      tone: stock.newsMomentumScore > 75 ? "amber" : "blue",
    },
    {
      title: "재무 안정성",
      body:
        stock.fundamentalScore < 55
          ? "재무 점수가 낮아 추가 확인이 필요합니다. 부채, 현금흐름, 이익률을 따로 봐야 합니다."
          : "재무 점수는 양호합니다. 밸류에이션과 성장성의 균형을 확인합니다.",
      tone: stock.fundamentalScore < 55 ? "amber" : "green",
    },
  ] as const;

  return (
    <ModalFrame
      title={`${stock.name} 리스크`}
      description="현재 사용자 성향에 맞춰 확인해야 할 위험 신호입니다."
      width="max-w-2xl"
      testId="modal-risk"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={stock.riskLevel === "HIGH" ? "red" : stock.riskLevel === "LOW" ? "green" : "amber"}>
            위험 {riskLabel(stock.riskLevel)}
          </Badge>
          <Badge tone="slate">{stock.sector}</Badge>
          <Badge tone="blue">변동성 {stock.volatilityScore}</Badge>
        </div>

        <ModalMetricGrid>
          <ModalMetric label="변동성" value={`${stock.volatilityScore}`} tone={stock.volatilityScore > 70 ? "red" : "green"} />
          <ModalMetric label="뉴스 반응" value={`${stock.newsMomentumScore}`} tone={stock.newsMomentumScore > 75 ? "amber" : "blue"} />
          <ModalMetric label="재무 점수" value={`${stock.fundamentalScore}`} tone={stock.fundamentalScore < 55 ? "amber" : "green"} />
        </ModalMetricGrid>

        <ModalSection title="확인할 위험">
          <div className="space-y-2">
            {risks.map((risk) => (
              <ModalNotice key={risk.title} title={risk.title} tone={risk.tone} icon={AlertTriangle}>
                {risk.body}
              </ModalNotice>
            ))}
          </div>
        </ModalSection>

        <ModalNotice title="투자 판단 기준" icon={ShieldCheck} tone="blue">
          리스크 설명은 참고 정보입니다. 실제 투자 결정은 투자 기간, 손실 허용 범위, 현재 포트폴리오 비중을 함께 놓고 판단해야 합니다.
        </ModalNotice>
      </div>
    </ModalFrame>
  );
}

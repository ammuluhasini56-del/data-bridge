import type {
  DataRequestRecord,
  DonationRecord,
  OperatorDoc,
  OperatorName,
} from '../types';

export interface OperatorTransferCapability {
  operator: OperatorName;
  liveTransferSupported: boolean;
  supportLabel: string;
  methodNote: string;
  maxTransferMb: number;
  adapterStatus: 'unconfigured' | 'authorized';
}

/**
 * Extensible Operator Integration Adapter Layer.
 * Never invents API endpoints, never scrapes private operator apps,
 * never collects SIM passwords or telecom OTPs.
 */
export function getOperatorCapability(
  operator: OperatorName,
  operators: OperatorDoc[]
): OperatorTransferCapability {
  const found = operators.find(
    (op) => op.name.toLowerCase() === operator.toLowerCase()
  );

  if (!found || !found.liveTransferSupported) {
    return {
      operator,
      liveTransferSupported: false,
      supportLabel: found?.supportLabel ?? 'Live Transfer Unavailable',
      methodNote:
        found?.transferMethodNote ??
        'No authorized telecom transfer API is currently configured for this operator. Demo simulation only is available without awarding real points.',
      maxTransferMb: 0,
      adapterStatus: 'unconfigured',
    };
  }

  return {
    operator,
    liveTransferSupported: true,
    supportLabel: found.supportLabel,
    methodNote:
      found.transferMethodNote ?? 'Authorized partner integration enabled.',
    maxTransferMb: found.maxTransferMb ?? 0,
    adapterStatus: 'authorized',
  };
}

export interface MatchEvaluation {
  compatible: boolean;
  score: number;
  reasons: string[];
  operatorSupported: boolean;
  matchedAmountMb: number;
}

/**
 * Transparent, deterministic Donor-Seeker compatibility matcher.
 * Never pairs incompatible operators or bypasses eligibility rules.
 */
export function evaluateMatch(
  donation: DonationRecord,
  request: DataRequestRecord,
  operators: OperatorDoc[]
): MatchEvaluation {
  const reasons: string[] = [];

  if (donation.donorId === request.seekerId) {
    return {
      compatible: false,
      score: 0,
      reasons: ['Cannot match a user with their own listing.'],
      operatorSupported: false,
      matchedAmountMb: 0,
    };
  }

  if (donation.operator !== request.operator) {
    return {
      compatible: false,
      score: 0,
      reasons: [
        `Incompatible operators (${donation.operator} vs ${request.operator}).`,
      ],
      operatorSupported: false,
      matchedAmountMb: 0,
    };
  }

  const cap = getOperatorCapability(donation.operator, operators);
  let score = 40;
  reasons.push(`Same telecom operator (${donation.operator})`);

  // Data amount coverage
  const matchedAmountMb = Math.min(donation.amountMb, request.amountMb);
  if (donation.amountMb >= request.amountMb) {
    score += 25;
    reasons.push('Donor covers 100% of requested data amount');
  } else if (donation.amountMb >= request.amountMb * 0.5) {
    score += 15;
    reasons.push('Donor covers partial amount (50%+)');
  } else {
    score += 5;
    reasons.push('Donor covers a smaller portion of requested amount');
  }

  // Location match (state / district)
  if (
    donation.state.toLowerCase() === request.state.toLowerCase() &&
    donation.district.toLowerCase() === request.district.toLowerCase()
  ) {
    score += 20;
    reasons.push(`Same district (${donation.district}, ${donation.state})`);
  } else if (donation.state.toLowerCase() === request.state.toLowerCase()) {
    score += 12;
    reasons.push(`Same state (${donation.state})`);
  } else {
    score += 4;
    reasons.push('Cross-state India-wide match');
  }

  // Urgency priority
  if (request.urgency === 'emergency') {
    score += 15;
    reasons.push('Emergency internet requirement prioritized');
  } else if (request.urgency === 'urgent') {
    score += 10;
    reasons.push('Urgent request prioritized');
  } else if (request.urgency === 'soon') {
    score += 6;
    reasons.push('Near-term need prioritized');
  } else {
    score += 3;
    reasons.push('Standard request urgency');
  }

  if (!cap.liveTransferSupported) {
    reasons.push(
      `Notice: ${donation.operator} live transfer API is currently unavailable (Demo Simulation only)`
    );
  }

  return {
    compatible: true,
    score: Math.min(100, score),
    reasons,
    operatorSupported: cap.liveTransferSupported,
    matchedAmountMb,
  };
}

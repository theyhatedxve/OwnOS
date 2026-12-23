import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppIcon } from '../AppIcon';
import { type LiteralEnvelopeCard } from '../../logic/finance/cashflowRepository';
import { type Styles } from './FinanceControls';

export function BudgetEnvelopes({
  styles,
  literalEnvelopes,
  displayMoney,
  onNew,
  onDetails,
}: {
  styles: Styles;
  literalEnvelopes: LiteralEnvelopeCard[];
  displayMoney: (minor: number, code: string) => string;
  onNew: () => void;
  onDetails: (envelope: LiteralEnvelopeCard) => void;
}) {
  const [highlightedEnvelopeId, setHighlightedEnvelopeId] = useState<
    string | null
  >(null);
  const [stackOffset, setStackOffset] = useState(0);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleCluster}>
          <Text accessibilityRole="header" style={styles.sectionEyebrow}>
            Envelopes
          </Text>
          <Text style={styles.sectionCountText}>
            {literalEnvelopes.length}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onNew}
          style={({ pressed }) => [
            styles.sectionPillBtn,
            pressed && styles.pressed,
          ]}
        >
          <AppIcon name="plus" size={14} color="#7525D8" />
          <Text style={styles.sectionPillBtnText}>New envelope</Text>
        </Pressable>
      </View>

      <View style={styles.envelopeStack}>
        {(() => {
          const total = literalEnvelopes.length;
          const visibleCount = Math.min(3, total);
          const safeOffset = total > 0 ? stackOffset % total : 0;
          const visibleEnvelopes = Array.from(
            { length: visibleCount },
            (_, i) => literalEnvelopes[(safeOffset + i) % total]
          );

          return visibleEnvelopes.map((env, index) => {
            const isHighlighted = highlightedEnvelopeId === env.id;
            return (
              <Pressable
                key={env.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isHighlighted }}
                onPress={() => {
                  if (isHighlighted) {
                    onDetails(env);
                  } else {
                    setHighlightedEnvelopeId(env.id);
                  }
                }}
                style={({ pressed }) => [
                  styles.envelopeCardStacked,
                  {
                    backgroundColor: env.colorToken,
                    zIndex: isHighlighted ? 50 : index + 1,
                  },
                  index > 0 && !isHighlighted && styles.envelopeCardOverlap,
                  isHighlighted && styles.envelopeCardHighlighted,
                  pressed && styles.pressed,
                ]}
              >
                {/* Physical Envelope V-Flap Fold */}
                <Svg
                  style={styles.envelopeFlapSvg}
                  width="100%"
                  height={62}
                  viewBox="0 0 320 62"
                  preserveAspectRatio="none"
                >
                  <Path
                    d="M 0 0 L 160 52 L 320 0 Z"
                    fill="rgba(255, 255, 255, 0.13)"
                  />
                  <Path
                    d="M 0 0 L 160 52 L 320 0"
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.24)"
                    strokeWidth={1.5}
                  />
                </Svg>

                <View style={styles.envelopeHeaderRow}>
                  <View style={styles.envelopeTitleLeft}>
                    <View style={styles.literalIconBadge}>
                      <AppIcon name="envelope" size={18} color="#FFFFFF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Text style={styles.literalName} numberOfLines={1}>
                          {env.name}
                        </Text>
                        {env.isExtraMoney ? (
                          <View style={styles.literalAutoBadge}>
                            <Text style={styles.literalAutoText}>AUTO</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.literalMeta} numberOfLines={1}>
                        {env.isExtraMoney
                          ? 'Remainder & auto expenses'
                          : `Envelope · ${env.currencyCode}`}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.envelopePeekAmount} numberOfLines={1}>
                    {displayMoney(env.balanceMinor, env.currencyCode)}
                  </Text>
                </View>

                <View style={styles.literalBottomBar}>
                  <View>
                    <Text style={styles.literalBalanceLabel}>BALANCE</Text>
                    <Text
                      style={styles.literalBalanceAmount}
                      numberOfLines={1}
                    >
                      {displayMoney(env.balanceMinor, env.currencyCode)}
                    </Text>
                  </View>

                  {isHighlighted ? (
                    <View style={styles.tapHintPill}>
                      <Text style={styles.tapHintText}>
                        Tap again for details
                      </Text>
                      <AppIcon
                        name="chevron-right"
                        size={13}
                        color="#FFFFFF"
                      />
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          });
        })()}

        {literalEnvelopes.length > 3 ? (
          <View style={styles.deckPagerRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous envelope"
              onPress={() => {
                const total = literalEnvelopes.length;
                setStackOffset((prev) => (prev - 1 + total) % total);
                setHighlightedEnvelopeId(null);
              }}
              style={({ pressed }) => [
                styles.deckPagerBtn,
                pressed && styles.pressed,
              ]}
            >
              <AppIcon name="chevron-left" size={14} color="#7525D8" />
              <Text style={styles.deckPagerBtnText}>Prev</Text>
            </Pressable>

            <View style={styles.deckPagerDots}>
              {literalEnvelopes.map((env, idx) => {
                const active =
                  idx === stackOffset % literalEnvelopes.length;
                return (
                  <View
                    key={env.id}
                    style={[styles.deckDot, active && styles.deckDotActive]}
                  />
                );
              })}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next envelope"
              onPress={() => {
                const total = literalEnvelopes.length;
                setStackOffset((prev) => (prev + 1) % total);
                setHighlightedEnvelopeId(null);
              }}
              style={({ pressed }) => [
                styles.deckPagerBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.deckPagerBtnText}>Rotate</Text>
              <AppIcon name="chevron-right" size={14} color="#7525D8" />
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}

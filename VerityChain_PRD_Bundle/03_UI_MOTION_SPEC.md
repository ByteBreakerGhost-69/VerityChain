# UI and Motion Direction

## Visual system
A calm, high-trust interface with deep ink surfaces, soft neutral backgrounds, a restrained spectral accent, crisp typography, and clear status badges. Avoid excessive neon, crypto clichés, and visual noise.

## Signature visual
An animated credential journey: issuer creates a credential → integrity reference is anchored → holder receives it → verifier checks the disclosed proof and current status. Keep each stage legible and label what the chain does and does not prove.

## Ghost mascot
Create an original, friendly ghost character with a compact floating silhouette, expressive eyes, small hands, and a simple recognizable outline. The mascot can:
- Float gently in idle states.
- Wave on onboarding.
- Point toward a helpful hint.
- Peek from an empty state.
- Celebrate a completed, non-sensitive action.
- Switch to a calm neutral pose on errors.

The ghost must not suggest that it personally verified a credential, guarantee security, or replace a human support channel.

## Motion rules
- Default microinteraction duration: 160–280 ms.
- Large scene transitions: keep short and skippable.
- No scroll hijacking, flashing, or motion-only status communication.
- Pause decorative motion when off-screen.
- Honor `prefers-reduced-motion` and expose a motion setting.
- All content must remain understandable with animation disabled.
- Provide low-end device and slow-network fallbacks.

## Suggested pages
1. Landing page with animated credential pipeline.
2. Sign-in and organization onboarding.
3. Issuer dashboard.
4. Credential template builder.
5. Issue credential flow.
6. Holder wallet.
7. Credential detail and share consent.
8. Verifier lookup and result.
9. Audit history.
10. Admin/support console.

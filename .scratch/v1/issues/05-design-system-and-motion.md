# 05: Design system and motion basics

**What to build:** The shared visual and motion building blocks every later ticket uses, shown on a dev-only playground page. This is prefactoring: it is verified on the playground, not through a user flow. See spec: Motion primitives, Optimistic update layer (toast only); user stories 29–33, 36.

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-agent

- [ ] Design tokens: colors (including a warm food pulse, green activity pulse, and soft over-goal color), type scale, spacing
- [ ] Components: buttons, +/− steppers, numeric keypad input (never opens the full keyboard), bottom tab bar, undo toast
- [ ] Animated number: eased count up/down in under 600 ms; when the target changes mid-animation it retargets from its current value instead of queuing
- [ ] Progress ring: fills and pulls back; draws a second soft lap when over goal, with "N over" text and no red
- [ ] Floating delta label ("−430" / "+250") that rises into the number
- [ ] Color pulse primitive
- [ ] All motion respects `prefers-reduced-motion`: instant number changes, static color changes instead of pulses
- [ ] Animations never block input or delay state changes
- [ ] Playground page demonstrates each primitive, including rapid repeated changes and reduced motion; it is not reachable in production

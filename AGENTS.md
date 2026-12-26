# Repository Guidelines

Tether is a local-only, long-distance relationship app MVP built with Expo (React Native + TypeScript). All data lives on-device behind repository interfaces so a backend can be swapped in later.

## Project Structure & Module Organization

- `App.tsx` — entry; hydrates the store and renders navigation.
- `src/domain/` — TypeScript models and the `PersistenceAdapter` seam.
- `src/data/local/` — AsyncStorage persistence, seed/demo data.
- `src/store/useAppStore.ts` — Zustand store; the only consumer of persistence.
- `src/services/` — pure logic (time, availability) — keep pure and unit-testable.
- `src/components/ui/` — reusable design-system components.
- `src/features/<feature>/` — screens and feature-specific components.
- `src/navigation/` — React Navigation bottom tabs.
- `src/theme/` — design tokens and `useTheme`.

## Build, Test, and Development Commands

```bash
npx expo start        # start the dev server
npx expo start --ios  # run on iOS simulator
npx expo start --android  # run on Android emulator
npx expo install <pkg>    # add SDK-compatible dependencies
npx tsc --noEmit          # typecheck
npx jest --runInBand      # unit tests
npx expo-doctor           # dependency/config health check
```

Run `tsc`, `jest`, and `expo-doctor` before finishing a task.

## Coding Style & Naming Conventions

- TypeScript strict mode; 2-space indentation; semicolons; single quotes.
- Components: `PascalCase` files; hooks `useXxx`; pure helpers `camelCase`.
- Keep UI components in `components/ui/`; feature logic in `features/<name>/`.
- Style via `StyleSheet.create` using `spacing`, `radius`, `type` tokens from `src/theme/tokens.ts`.
- Use `useTheme()` for colors; never hard-code hex outside `theme/`.

## Testing Guidelines

- Jest + `jest-expo`; unit tests live in `src/**/__tests__/`.
- Focus tests on pure services: `availability`, `time`, repository CRUD, countdown/overlap logic.
- Name tests `*.test.ts` and describe behavior, not implementation.

## Commit & Pull Request Guidelines

- Keep commits small and scoped (`feat:`, `fix:`, `refactor:`, `chore:`).
- PRs must state what was tested (unit, typecheck, bundle) and note any native module additions.
- Native modules require a development build (`npx expo run:ios|android`); Expo Go lacks `react-native-maps`.

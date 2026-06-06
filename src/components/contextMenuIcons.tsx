import type { ReactNode } from 'react'

const stroke = { stroke: 'currentColor', strokeWidth: 2, fill: 'none' as const }

function wrap(children: ReactNode) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      {children}
    </svg>
  )
}

export function IconListTasks() {
  return wrap(
    <>
      <path {...stroke} d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" strokeLinecap="round" />
    </>,
  )
}

export function IconCalendarDay() {
  return wrap(
    <>
      <rect {...stroke} x="3" y="4" width="18" height="18" rx="2" />
      <path {...stroke} d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
    </>,
  )
}

export function IconCopy() {
  return wrap(
    <>
      <rect {...stroke} x="9" y="9" width="13" height="13" rx="2" />
      <path {...stroke} d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>,
  )
}

export function IconCheckDone() {
  return wrap(
    <>
      <path {...stroke} d="M22 11.08V12a10 10 0 1 1-5.93-9.14" strokeLinecap="round" />
      <path {...stroke} d="M22 4L12 14.01l-3-3" strokeLinecap="round" strokeLinejoin="round" />
    </>,
  )
}

export function IconUndoDone() {
  return wrap(
    <>
      <path
        {...stroke}
        d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path {...stroke} d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
    </>,
  )
}

export function IconTrash() {
  return wrap(
    <>
      <path {...stroke} d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" strokeLinecap="round" />
      <path {...stroke} d="M10 11v6M14 11v6" strokeLinecap="round" />
    </>,
  )
}

export function IconUsersAll() {
  return wrap(
    <>
      <path {...stroke} d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle {...stroke} cx="9" cy="7" r="4" />
      <path {...stroke} d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" />
    </>,
  )
}

export function IconBookClear() {
  return wrap(
    <>
      <path {...stroke} d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" strokeLinecap="round" />
      <path {...stroke} d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path {...stroke} d="M8 7h8M8 11h6" strokeLinecap="round" />
    </>,
  )
}

export function IconMapClear() {
  return wrap(
    <>
      <path {...stroke} d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle {...stroke} cx="12" cy="10" r="3" />
    </>,
  )
}

export function IconFilterReset() {
  return wrap(
    <>
      <path {...stroke} d="M23 4v6h-6" strokeLinecap="round" strokeLinejoin="round" />
      <path {...stroke} d="M1 20v-6h6" strokeLinecap="round" strokeLinejoin="round" />
      <path
        {...stroke}
        d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>,
  )
}

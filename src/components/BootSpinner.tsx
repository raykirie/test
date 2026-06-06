type Props = {
  label?: string
}

export function BootSpinner({ label = 'Загрузка' }: Props) {
  return (
    <>
      <div className="boot-spinner" aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
    </>
  )
}

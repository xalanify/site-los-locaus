import { Children, cloneElement, isValidElement, useId } from 'react'

/* ============================================================
   Field — campo de formulário acessível do Studio
   ------------------------------------------------------------
   Garante sempre:
   - label visível ligada ao controlo (htmlFor/id)
   - ajuda contextual ligada por aria-describedby
   - erro junto ao campo, ligado por aria-describedby + role=alert
   - aria-invalid / aria-required corretos
   ============================================================ */

export function Field({
  id,
  label,
  help,
  error,
  required = false,
  optional = false,
  className = '',
  children,
  ...rest
}) {
  const gerado = useId()
  const fieldId = id || `campo-${gerado.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const ajudaId = help ? `${fieldId}-ajuda` : undefined
  const erroId = error ? `${fieldId}-erro` : undefined
  const describedBy =
    [ajudaId, erroId].filter(Boolean).join(' ') || undefined

  const propsControlo = (props) => ({
    id: props.id || fieldId,
    'aria-invalid': error ? true : undefined,
    'aria-describedby':
      [props['aria-describedby'], describedBy].filter(Boolean).join(' ') || undefined,
    'aria-required': required ? true : undefined,
    className:
      [props.className, error ? 'st-input--error' : ''].filter(Boolean).join(' ') ||
      undefined,
  })

  let controlo = children
  if (
    isValidElement(children) &&
    children.type === 'div' &&
    String(children.props.className || '').includes('st-password-wrap')
  ) {
    // Permite envolver o input (ex.: botão mostrar/ocultar palavra-passe)
    // mantendo o label ligado diretamente ao input.
    controlo = cloneElement(
      children,
      {},
      Children.map(children.props.children, (parte, i) =>
        i === 0 && isValidElement(parte)
          ? cloneElement(parte, propsControlo(parte.props || {}))
          : parte,
      ),
    )
  } else if (isValidElement(children)) {
    controlo = cloneElement(children, propsControlo(children.props || {}))
  }

  return (
    <div
      className={`st-field ${error ? 'st-field--erro' : ''} ${className}`.trim()}
      {...rest}
    >
      <label className="st-label" htmlFor={fieldId}>
        <span>{label}</span>
        {required ? (
          <span className="st-req" aria-hidden="true">
            *
          </span>
        ) : optional ? (
          <span className="st-opcional">(opcional)</span>
        ) : null}
      </label>
      {controlo}
      {help && (
        <p id={ajudaId} className="st-help">
          {help}
        </p>
      )}
      {error && (
        <p id={erroId} className="st-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export function CheckboxField({
  id,
  label,
  help,
  error,
  className = '',
  children,
}) {
  const gerado = useId()
  const fieldId = id || `check-${gerado.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const ajudaId = help ? `${fieldId}-ajuda` : undefined
  const erroId = error ? `${fieldId}-erro` : undefined

  let controlo = children
  if (isValidElement(children)) {
    const props = children.props || {}
    controlo = cloneElement(children, {
      id: props.id || fieldId,
      'aria-invalid': error ? true : undefined,
      'aria-describedby':
        [props['aria-describedby'], ajudaId, erroId].filter(Boolean).join(' ') ||
        undefined,
    })
  }

  return (
    <div className={`st-field st-check-field ${error ? 'st-field--erro' : ''} ${className}`.trim()}>
      <label className="st-check" htmlFor={fieldId}>
        {controlo}
        <span>{label}</span>
      </label>
      {help && (
        <p id={ajudaId} className="st-help">
          {help}
        </p>
      )}
      {error && (
        <p id={erroId} className="st-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default Field

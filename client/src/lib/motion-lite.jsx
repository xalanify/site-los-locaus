import React, { forwardRef } from 'react'

/* ============================================================
   motion-lite — substitui o framer-motion sem animações JS.
   ------------------------------------------------------------
   O site Studio não usa animações contínuas nem bibliotecas
   pesadas de movimento. Os componentes abaixo mantêm a mesma
   API declarativa (motion.*, AnimatePresence) mas renderizam
   elementos normais e ignoram as props de animação.
   ============================================================ */

const PROPS_MOTION = new Set([
  'initial',
  'animate',
  'exit',
  'transition',
  'variants',
  'whileHover',
  'whileTap',
  'whileFocus',
  'whileInView',
  'whileDrag',
  'viewport',
  'layout',
  'layoutId',
  'layoutRoot',
  'layoutScroll',
  'drag',
  'dragConstraints',
  'dragElastic',
  'dragMomentum',
  'dragTransition',
  'dragControls',
  'dragListener',
  'dragSnapToOrigin',
  'dragDirectionLock',
  'onDrag',
  'onDragStart',
  'onDragEnd',
  'onDirectionLock',
  'onDragTransitionEnd',
  'onAnimationComplete',
  'onAnimationStart',
  'onUpdate',
  'onViewportEnter',
  'onViewportLeave',
  'custom',
  'inherit',
  'transformTemplate',
  'reducedMotion',
  'forceRender',
])

const cache = new Map()

function criar(tag) {
  if (cache.has(tag)) return cache.get(tag)
  const Comp = forwardRef(function MotionLite({ children, ...props }, ref) {
    const limpo = {}
    for (const chave in props) {
      if (PROPS_MOTION.has(chave)) continue
      limpo[chave] = props[chave]
    }
    return React.createElement(tag, { ...limpo, ref }, children)
  })
  Comp.displayName = `MotionLite(${tag})`
  cache.set(tag, Comp)
  return Comp
}

export const motion = new Proxy(
  {},
  {
    get(_, tag) {
      if (typeof tag !== 'string') return undefined
      return criar(tag)
    },
  },
)

export function AnimatePresence({ children }) {
  return React.createElement(React.Fragment, null, children)
}

export default { motion, AnimatePresence }

import { Mark, mergeAttributes } from '@tiptap/core'

const TextClass = Mark.create({
  name: 'textClass',

  addAttributes() {
    return {
      class: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[class]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), 0]
  },
})

export default TextClass

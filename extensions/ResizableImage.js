import { Node, mergeAttributes } from '@tiptap/core'

const ResizableImage = Node.create({
  name: 'image',

  inline: false,
  group: 'block',
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: null },
      width: { default: 'auto' },
    }
  },

  parseHTML() {
    return [{ tag: 'img[src]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes)]
  },

  addNodeView() {
    return ({ node, editor }) => {
      const wrapper = document.createElement('div')
      wrapper.contentEditable = false
      wrapper.style.position = 'relative'
      wrapper.style.display = 'inline-block'

      const img = document.createElement('img')
      img.src = node.attrs.src
      img.alt = node.attrs.alt || ''
      img.style.width = node.attrs.width
      img.style.display = 'block'
      img.style.maxWidth = '100%'

      const handle = document.createElement('div')
      handle.classList.add('resize-handle')
      handle.style.width = '15px'
      handle.style.height = '15px'
      handle.style.background = 'blue'
      handle.style.position = 'absolute'
      handle.style.right = '0'
      handle.style.bottom = '0'
      handle.style.cursor = 'nwse-resize'

      handle.addEventListener('mousedown', (e) => {
        e.preventDefault()
        const startX = e.clientX
        const startWidth = img.offsetWidth

        const onMouseMove = (e) => {
          const newWidth = startWidth + (e.clientX - startX)
          img.style.width = `${newWidth}px`
        }

        const onMouseUp = () => {
          editor.commands.updateAttributes('image', {
            width: img.style.width,
          })
          document.removeEventListener('mousemove', onMouseMove)
          document.removeEventListener('mouseup', onMouseUp)
        }

        document.addEventListener('mousemove', onMouseMove)
        document.addEventListener('mouseup', onMouseUp)
      })

      // Append to wrapper
      wrapper.appendChild(img)
      wrapper.appendChild(handle)

      return {
        dom: wrapper,
        update(updatedNode) {
          if (updatedNode.type.name !== 'image') return false

          img.src = updatedNode.attrs.src
          img.alt = updatedNode.attrs.alt || ''
          img.style.width = updatedNode.attrs.width

          return true
        }
      }
    }
  }
})

export default ResizableImage

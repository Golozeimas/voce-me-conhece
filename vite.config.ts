import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const libraries = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/dm-sans',
  '@fontsource-variable/fraunces',
]
export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'bundle-licenses',
      apply: 'build',
      transformIndexHtml(html) {
        const notices = libraries
          .map((id) => id + '\n' + readFileSync('node_modules/' + id + '/LICENSE', 'utf8'))
          .join('\n\n')
        return html.replace(
          '</body>',
          '<template id="licenses">' +
            notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
            '</template></body>',
        )
      },
    },
  ],
})

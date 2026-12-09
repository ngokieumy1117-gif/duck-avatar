import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { Mood, Who } from '../types'
import { CAT, DUCK as DUCK_ART, MONKEY } from './avatars'
import { makeColors } from './make-colors.js'

// Daytime pixel look: warm cream paper, duck-yellow accent, beak orange warning,
// monkey brown for the "pro" role. Accents are a shade deeper than the dark
// version so they stay readable on a light ground.
const { theme, problems } = makeColors({
  label: 'Pixel duck day',
  only: 'light',
  roles: {
    accent: '#d98a00',
    danger: '#c43d3d',
    success: '#3f8a4a',
    warning: '#c46a14',
    pro: '#8a5a44',
  },
  light: {
    gray: {
      anchors: {
        'surface-0': '#f6f0e2',
        'surface-1': '#faf6ec',
        'surface-2': '#fffcf4',
        'text-primary': '#2a241d',
        'text-secondary': '#544a3d',
        'text-muted': '#6a5f50',
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'light',
  style: {
    // Your messages: yellow-orange rounded bubbles. Replies: big rounded white cards.
    UserMessage: {
      backgroundColor: '#ffa726',
      color: '#2a1a05',
      radius: 22,
      paddingX: 18,
      paddingY: 12,
    },
    AssistantMessage: {
      backgroundColor: '#ffffff',
      color: '#2a241d',
      borderColor: '#eadfc6',
      borderWidth: 1,
      radius: 20,
      paddingX: 18,
      paddingY: 14,
    },
    ToolUse: { backgroundColor: '#efe6d0', color: '#544a3d', radius: 8, paddingX: 8 },
  },
}
const PANE = 'duck-avatar'

// Softer face for the duck: the toothy grin becomes a small closed smile and
// pink blush goes under the eyes. Drawn over the beak just before the arm
// group, inside the bobbing group, so it moves with the duck in every mood.
const CUTE =
  // Beak interior, rows 24-26, painted over the teeth.
  '<path fill="#e8832a" d="M23 24h19v3h-19z"/>' +
  // A little smile.
  '<path fill="#4a2008" d="M28 24h1v1h-1zM29 25h4v1h-4zM33 24h1v1h-1z"/>' +
  // Blush.
  '<path fill="#ff8fa3" d="M12 18h4v2h-4zM34 18h4v2h-4z"/>' +
  '<path fill="#ffc2cd" d="M12 18h1v1h-1zM34 18h1v1h-1z"/>'

// The resting eyes looked sideways (a smirk); these look straight ahead,
// round pupils with a shine. Kept in the blinking group so blinks still work.
const SOFT_EYES =
  '<g class="eyes blink">' +
  '<path fill="#ffffff" d="M13 15h8v2h-8zM30 15h8v2h-8z"/>' +
  '<path fill="#14100a" d="M16 15h3v2h-3zM33 15h3v2h-3z"/>' +
  '<path fill="#ffffff" d="M16 15h1v1h-1zM33 15h1v1h-1z"/>' +
  '</g>'

const DUCK: Record<string, string> = Object.fromEntries(
  Object.entries(DUCK_ART).map(([key, svg]) => [
    key,
    svg
      .replace('<g class="arm">', `${CUTE}<g class="arm">`)
      .replace(/<g class="eyes blink">.*?<\/g>/, SOFT_EYES),
  ]),
)

const mood = atom({ plugin: 'duck-avatar', key: 'mood' } as const, 'idle' as Mood)
const who = atom({ plugin: 'duck-avatar', key: 'who' } as const, 'duck' as Who)

const tick = atom({ plugin: 'duck-avatar', key: 'tick' } as const, 0)

// What the big duck says under each mood, a new line each time the mood moves.
const LINES: Record<Mood, string[]> = {
  idle: [
    'Em đứng đây đợi người đẹp nãy giờ, chân tê rần luôn rồi nè 🦆',
    'Người đẹp ơi, nói gì đi, em ngồi không buồn quá à...',
    'Quạc? Có việc chưa người đẹp? Em khởi động xong từ lâu rồi.',
    'Em đang tập vỗ cánh chờ người đẹp, sắp bay được rồi đó.',
    'Không có việc thì em ngủ gật nha, người đẹp réo một tiếng là em dậy liền.',
    'Rảnh quá em đếm lông: 9.999 cọng, thiếu một cọng, nghi ngờ có người lấy.',
    'Chào người đẹp! Hôm nay em vẫn đáng yêu như mọi khi nha.',
  ],
  thinking: [
    'Đợi em xíu nha người đẹp, não vịt đang load... 🧠',
    'Em đang nghĩ, đừng làm ồn nha, sắp ra rồi.',
    'Hmmmm... câu này khó ghê, để em gãi đầu cái đã.',
    'Quạc quạc quạc... (đây là tiếng em đang suy nghĩ)',
    'Em đang lục lại trong đầu, hình như để dưới cái bánh mì.',
    'Đang cân nhắc... cân hơi nặng, cho em thêm một nhịp.',
    'Suy nghĩ cũng tốn calo đó người đẹp, nhớ cho em ăn nha.',
  ],
  working: [
    'Em đang cày, mồ hôi rơi tèm lem rồi nè 💦',
    'Đang làm, đang làm! Người đẹp đừng nhìn, em ngại.',
    'Cánh nhỏ nhưng chăm chỉ, người đẹp yên tâm nha.',
    'Em gõ nhanh tới bốc khói, người đẹp thổi giùm em cái.',
    'Việc nhiều như lông vịt, nhưng em vẫn chấp hết.',
    'Làm xong em xin một cục bánh mì thôi, không đòi lương đâu.',
    'Tập trung cao độ, mắt híp lại là em đang nghiêm túc đó.',
  ],
  done: [
    'Xong rồi người đẹp ơi! Khen em đi, khen em đi 🥹✨',
    'Tèn ten! Em làm xong rồi, chấm điểm 10 nha.',
    'Hoàn thành! Em xin phép ưỡn ngực một cái.',
    'Done! Quạc quạc! (dịch: em giỏi quá trời luôn)',
    'Xong gọn như vịt lội nước, không dính giọt nào.',
    'Em xong rồi, giờ cho em nghỉ giải lao 5 phút nha người đẹp.',
    'Ngon lành cành đào! Người đẹp cần gì nữa cứ réo em.',
  ],
  error: [
    'Úi, có lỗi rồi người đẹp ơi! Không phải tại em đâu nha 😭',
    'Hic, em vấp chân té cái bịch, để em đứng dậy làm lại.',
    'Lỗi rồi! Em nghi có bé mèo nào đó ngồi lên bàn phím.',
    'Có gì đó hỏng, em đang tự nhận lỗi nhưng chưa chịu đâu.',
    'Oops! Cho em thử lại lần nữa, lần này em cẩn thận hơn.',
    'Quạc!!! Có chuyện không ổn, người đẹp đừng giận em nha...',
    'Em làm sai thì em xin lỗi, đừng đuổi em đi làm vịt quay.',
  ],
}
const LABEL: Record<Mood, string> = {
  idle: 'Waiting for you',
  thinking: 'Thinking...',
  working: 'Working...',
  done: 'Done!',
  error: 'Something went wrong',
}

// The band's duck: small when resting, and running back and forth across a
// track while Claude thinks or works. The run is CSS inside one SVG, so the
// band never redraws to animate it.
const SMALL = 28
// The band is this tall, about 30% more than the duck, so the duck gets a bit
// of air above and below it. The duck sits in the middle of it.
const TRACK_H = 36
const DUCK_Y = (TRACK_H - SMALL) / 2
// Short on purpose: the duck patrols about half of the band, not all of it.
const TRACK_W = 180

// The avatar placed on a TRACK_W x SMALL track: standing at the left when
// `seconds` is null, else running there and back once every `seconds`.
// Every mood draws the same track, so the band never changes size.
function track(avatar: string, seconds: number | null): string {
  const inner = avatar
    .replace(/^<svg([^>]*)>/, (_, attrs: string) => {
      const kept = attrs.replace(/\s(?:xmlns|width|height|x|y)="[^"]*"/g, '')

      return `<svg x="0" y="${DUCK_Y}" width="${SMALL}" height="${SMALL}"${kept}><g class="hop">`
    })
    .replace(/<\/svg>\s*$/, '</g></svg>')
  const far = TRACK_W - SMALL
  // Out to the right facing right, then flipped (scaleX -1 about x=0, so the
  // extra translate of SMALL keeps it on the track) and back to the left.
  const style =
    seconds === null
      ? ''
      : `@keyframes run{0%{transform:translate(0px,0px) scaleX(1)}49.99%{transform:translate(${far}px,0px) scaleX(1)}` +
        `50%{transform:translate(${TRACK_W}px,0px) scaleX(-1)}100%{transform:translate(${SMALL}px,0px) scaleX(-1)}}` +
        `.run{animation:run ${seconds}s linear infinite}` +
        `@keyframes hop{0%,100%{transform:translateY(0px)}50%{transform:translateY(-2px)}}` +
        `.hop{animation:hop 0.32s ease-in-out infinite}`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TRACK_W} ${TRACK_H}" width="${TRACK_W}" height="${TRACK_H}" shape-rendering="crispEdges">` +
    `<style>${style}</style><g class="run">${inner}</g></svg>`
  )
}

const RUN_THINKING = track(DUCK.thinking ?? DUCK.idle ?? '', 5)
const RUN_WORKING = track(DUCK.working ?? DUCK.idle ?? '', 3)
const STAND: Record<string, string> = Object.fromEntries(
  Object.entries(DUCK).map(([key, svg]) => [key, track(svg, null)]),
)
const STAND_MONKEY = track(MONKEY, null)

let isReady = false

// A mod loaded mid-session never hears `session.start`, so the first event
// of any kind after a load does the same setup, once.
async function ensure($: EngineInterface) {
  if (isReady) return
  isReady = true
  await $.command.register({
    name: 'avatar',
    description: 'Open the avatar pane; "/avatar monkey" or "/avatar duck" switches character',
  })
  await $.command.register({
    name: 'duck-theme',
    description: 'Re-apply the pixel duck theme and say whether the app draws it',
  })
  void $.ui.open({ id: PANE, title: 'Avatar' })

  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
  if (unpainted !== undefined) $.ui.toast(unpainted)
  const applied = await $.theme.set(LOOK)
  if (!applied.isDrawn) $.ui.status(applied.reason)

  // Diagnostic for debugging: what the engine says about drawing.
  const surface = await $.session.surface()
  const surfaces = await $.session.surfaces()
  await $.fs.write('diag.json', JSON.stringify({ applied, surface, surfaces }, null, 2))
}

async function setMood($: EngineInterface, value: Mood) {
  // A new line only when the mood really changes, so a run of tool calls
  // doesn't flicker through the whole list.
  if ((await read($, mood)) !== value) await update($, tick, n => n + 1)
  await update($, mood, () => value)
}
export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await ensure($)

    return next(e)
  })

  on('command.run', { command: 'avatar' }, async ($, e) => {
    const arg = String((e as { args?: unknown }).args ?? '').trim()
    if (arg === 'monkey' || arg === 'duck') {
      await update($, who, () => arg)
    }
    await $.ui.open({ id: PANE, title: 'Avatar' })

    return { text: 'Avatar pane opened.' }
  })

  on('command.run', { command: 'duck-theme' }, async $ => {
    const set = await $.theme.set(LOOK)

    return {
      text: set.isDrawn
        ? `Theme applied (${problems.length} contrast notes).`
        : `Theme not drawn: ${set.reason}`,
    }
  })

  on('prompt.submit', async ($, e, next) => {
    await ensure($)
    await setMood($, 'thinking')

    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await setMood($, 'thinking')

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    await setMood($, 'working')

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      if (e.reason === 'answer') await setMood($, 'done')
      else if (e.reason === 'aborted') await setMood($, 'idle')
      else await setMood($, 'error')
    }

    return next(e)
  })

  // A small open-mouthed cat beside each of your own messages.
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    const resolved = $.ui.resolve(e)
    // The desktop app sends your prompts through the SDK, so `sdk` counts too.
    const kind = e.props.origin.kind
    const isYours =
      kind === 'composer' || kind === 'sdk' || kind === 'bridge' || kind === 'unclassified'
    if (!isYours || !('Svg' in resolved)) return next(e)

    const { Box, Text } = resolved

    // Drawn here, not by the app's own row: the app sizes its bubble in
    // monospace cells, narrower than real text, so words wrapped early. A Box
    // and a Text are laid out by the real text width. `round` draws rounded
    // corners; the border and the fill share one colour so it reads as a pill.
    return (
      <Box flexDirection="row" alignItems="flex-end" gap={1}>
        <Box flexGrow={1} flexShrink={1} flexDirection="row" justifyContent="flex-end">
          <Box
            borderStyle="round"
            borderColor="#ffa726"
            backgroundColor="#ffa726"
            paddingX={1}
          >
            <Text color="#141517">{e.props.text}</Text>
          </Box>
        </Box>
        <resolved.Svg source={CAT} alt="cat avatar" width={52} height={52} isInteractive />
      </Box>
    )
  })

  // A small duck at the head of each reply.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    const resolved = $.ui.resolve(e)
    if (!e.props.isFirstOfReply || e.props.isSummary || !('Svg' in resolved)) return next(e)

    const { Box } = resolved
    const character = await read($, who)
    const current = await read($, mood)
    const source = character === 'monkey' ? MONKEY : (DUCK[current] ?? DUCK.idle ?? '')
    const row = await next(e)

    // The duck stands outside the rounded card, on its left, bottom-aligned.
    return (
      <Box flexDirection="row" alignItems="flex-end" gap={1}>
        <resolved.Svg
          source={source}
          alt={`${character} avatar: ${current}`}
          width={52}
          height={52}
          isInteractive
        />
        {row}
      </Box>
    )
  })

  // A big duck in a band above the prompt, reacting to what Claude is doing.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const resolved = $.ui.resolve(e)
    if (e.props.hasSurvey || !('Svg' in resolved)) return next(e)

    const { Box, Text } = resolved
    const current = await read($, mood)
    const character = await read($, who)
    const n = await read($, tick)
    const source = character === 'monkey' ? MONKEY : (DUCK[current] ?? DUCK.idle ?? '')
    const lines = LINES[current]
    const line = lines[(n * 3) % lines.length] ?? LABEL[current]
    const isBusy = character === 'duck' && (current === 'thinking' || current === 'working')

    // One layout for every mood, so the band keeps the same size: the line on
    // the left, then the half-width track the duck stands or runs on, the
    // whole row packed to the left.
    const busySource = current === 'working' ? RUN_WORKING : RUN_THINKING
    const restSource =
      character === 'monkey' ? STAND_MONKEY : (STAND[current] ?? STAND.idle ?? source)

    return (
      <Box
        flexDirection="row"
        alignItems="center"
        justifyContent="flex-start"
        gap={1}
        paddingX={1}
        paddingY={0}
        backgroundColor="#fff3d6"
      >
        <Box flexShrink={1}>
          <Text dimColor wrap="truncate-end">
            {line}
          </Text>
        </Box>
        <resolved.Svg
          source={isBusy ? busySource : restSource}
          alt={isBusy ? `duck running: ${current}` : `${character} avatar: ${current}`}
          width={TRACK_W}
          height={TRACK_H}
          isInteractive
        />
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const resolved = $.ui.resolve(e)
    const { Box, Text } = resolved
    const current = await read($, mood)
    const character = await read($, who)
    const source = character === 'monkey' ? MONKEY : (DUCK[current] ?? DUCK.idle ?? '')

    return (
      <Box flexDirection="column" alignItems="center" gap={1}>
        {'Svg' in resolved && (
          <resolved.Svg
            source={source}
            alt={`${character} avatar: ${current}`}
            width={200}
            height={200}
            isInteractive
          />
        )}
        <Text>{LABEL[current]}</Text>
      </Box>
    )
  })
}

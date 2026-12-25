import axios, { AxiosError } from 'axios'
import { ref } from 'vue'

// Démonstration : quand le serveur ne répond pas, les pages publiques affichent
// des gardiens d'exemple (mêmes données que AppFixtures) au lieu d'une page vide.
// Leurs identifiants sont négatifs pour ne jamais être confondus avec de vrais gardiens.

// null : pas encore su, true : serveur injoignable, false : serveur en ligne
export const demoMode = ref(null)

// Délai avant d'afficher la démo. La vraie requête continue en arrière-plan :
// Render met parfois une minute à réveiller le serveur.
const PATIENCE_MS = 5000

const PUBLIC = /^\/(cities|services|pet_sitter_profiles|reviews|sitters\/busy)(\/|$)/

export function isPublicRead(config) {
  return (config.method ?? 'get').toLowerCase() === 'get' && PUBLIC.test(config.url ?? '')
}

function isServerDown(err) {
  return !err.response || [502, 503, 504].includes(err.response.status)
}

async function demoData({ url, params = {} }) {
  const { default: demo } = await import('./catalogue.json')
  const [, resource, id] = url.split('/')

  if (resource === 'sitters') return { busySitterIds: [] }
  if (resource === 'reviews') return demo.reviews.filter((r) => !params.target || r.target.id === Number(params.target))
  if (resource !== 'pet_sitter_profiles') return demo[resource]
  if (id) return demo.profiles.find((p) => p.id === Number(id))

  return demo.profiles
    .filter((p) =>
      (!params['user.city'] || p.user.city.id === params['user.city']) &&
      (!params.services || p.services.some((s) => s.id === params.services)) &&
      (!params.acceptedAnimalTypes || p.acceptedAnimalTypes.includes(params.acceptedAnimalTypes)) &&
      (!params['dailyRate[lte]'] || Number(p.dailyRate) <= params['dailyRate[lte]']) &&
      (!params.verified || p.verified))
    .sort((a, b) => b.rating - a.rating)
}

async function demoResponse(config) {
  demoMode.value = true
  const data = await demoData(config)
  const response = { data, status: data ? 200 : 404, statusText: '', headers: {}, config }
  if (!data) throw new AxiosError('Introuvable dans la démo', AxiosError.ERR_BAD_REQUEST, config, null, response)
  return response
}

// Adaptateur axios des lectures publiques
export function publicReadAdapter(config) {
  if (demoMode.value === true) return demoResponse(config)

  const request = axios.getAdapter(axios.defaults.adapter)(config)
  if (demoMode.value === false) return request

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => demoResponse(config).then(resolve, reject), PATIENCE_MS)
    request.then(
      (res) => {
        clearTimeout(timer)
        demoMode.value = false
        resolve(res)
      },
      (err) => {
        clearTimeout(timer)
        if (isServerDown(err)) {
          demoResponse(config).then(resolve, reject)
        } else {
          demoMode.value = false
          reject(err)
        }
      },
    )
  })
}

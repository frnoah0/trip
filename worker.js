import { onRequest } from './functions/plans.js'

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/plans') {
      return onRequest({ request, env })
    }
    return env.ASSETS.fetch(request)
  }
}

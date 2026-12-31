// Static asset server for the Pigeon Clicker site.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};

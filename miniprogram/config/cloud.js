const envId = "";

module.exports = Object.freeze({
  enabled: Boolean(envId),
  envId,
  collectionName: "tasks"
});

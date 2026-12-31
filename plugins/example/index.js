module.exports.activate = (context) => {
  context.registerCommand('example.hello', 'Example hello')
  context.registerView('example.view', 'Example view')
  context.registerStatusBar('example.status', 'Example plugin')
}

import { controller } from './stateMachine.js'
let decide
self.onmessage = ({ data }) => {
  if (data.grid) decide = controller(data)
  else self.postMessage(decide(data))
}

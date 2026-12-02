// run: node test.js   (spins up a local test DHT, no internet needed)
const createTestnet = require('hyperdht/testnet')
const { joinRoom } = require('./room')
messagelist = []
const [,, name, nick] = process.argv

function do_it(text){
    messagelist.append(text)
    console.log(text)
}

;(async () => {
    const a = joinRoom(name, { nick });
    a.on("ready", 
        () => console.log("Joined room " + name + " as " + nick)
    )
    a.on("join", 
        (person) => console.log(person.nick + " has joined the chat.")
    )
    a.on("disconnect",
        (person) => console.log(person.nick + " has left the chat. Oh, he forgot his keys!")
    )
    a.on("connect", 
        (person) => console.log(person.id + " is trying to connect.")
    )
    a.on("message", 
        (data, person) => do_it(person.nick + ": " + data.text)
    )
    a.on("error",
        (error) => console.log("Oh no! I tripped. The suspect: " + error.message)
    )

    process.stdin.on('data', (b) => {if (!b.toString().trim()){return;} a.send({ text: b.toString().trim() }); messagelist.append(name + ": " + b.toString().trim())})
    process.on('SIGINT', async () => { await a.leave(); process.exit() })

})()

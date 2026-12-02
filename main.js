// run: node test.js   (spins up a local test DHT, no internet needed)
const createTestnet = require('hyperdht/testnet')
const { joinRoom } = require('./room')
const [,, name, nick] = process.argv
;(async () => {
    a = joinRoom(name, { nick });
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
        (person) => console.log(person.nick + " is trying to connect.")
    )
    
})()

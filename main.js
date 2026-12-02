// run: node test.js (spins up a local test DHT, no internet needed)

const createTestnet = require('hyperdht/testnet')

const { joinRoom } = require('./room')

messagelist = []

const [,, name, nick] = process.argv
const fs = require('fs')
const file = 'history-' + name + '-' + nick + '.txt'
if (fs.existsSync(file)) { fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).forEach((l) => { messagelist.push(JSON.parse(l)); console.log(JSON.parse(l)) }) }

messagelist.push = (line) => { Array.prototype.push.call(messagelist, line); fs.appendFileSync(file, JSON.stringify(line) + '\n') }

function merge(lines){ lines.forEach((line) => { if (!messagelist.includes(line)) { messagelist.push(line); console.log(line) } }) }


function do_it(text){
    messagelist.push(text)
    console.log(text)
}


;(async () => {
    const a = joinRoom(name, { nick });

    a.on("ready", 
        () => console.log("Joined room " + name + " as " + nick)
    )

    a.on('join', (person) => {
        const others = [...a.peers.keys()].filter((id) => id !== person.id)
        const lowest = [...others, a.id].sort()[0]
        if (lowest === a.id && messagelist.length > 0) {
            a.sendTo(person, { type: 'history', messagelist: messagelist })
        }
    })


    a.on("disconnect",
        (person) => console.log(person.nick + " has left the chat. Oh, he forgot his keys!")
    )

    a.on("connect", 
        (person) => console.log(person.id + " is trying to connect.")
    )

    a.on("message", 
        (data, person) => data.type === 'history' ? merge(data.messagelist) : do_it(person.nick + ": " + data.text)
    )

    a.on("error",
        (error) => console.log("Oh no! I tripped. The suspect: " + error.message)
    )


    process.stdin.on('data', (b) => {if (!b.toString().trim()){return;} a.send({ text: b.toString().trim() }); messagelist.push(nick + ": " + b.toString().trim())})
    process.on('SIGINT', async () => { await a.leave(); process.exit() })


    })()

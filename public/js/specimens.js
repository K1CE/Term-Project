const pug = require('pug');
const fs = require('fs');

const specimenTemplate = pug.compileFile('specimen.pug');


const specimens = [
    {
        id: 1,
        name: "Keyboard",
        price: 79.99,
        image: "/images/keyboard.jpg",
        hazard: 1
    },
    {
        id: 2,
        name: "Gaming Mouse",
        price: 39.99,
        image: "/images/mouse.jpg",
        hazard: 1
    }
];

const html = specimens.map(specimen =>
    specimenTemplate({ specimen })
).join('\n');

//fs.writeFileSync('public/specimens.html', html);

function displaySpecimens() {
    const container = document.querySelector(".specimens");

    container.innerHTML = specimens.map(specimen => `
        <div class="specimen-card">
            <img src="${specimen.image}" alt="${specimen.name}">
            <h2>${specimen.name}</h2>
            <p>$${specimen.price.toFixed(2)}</p>
            <p>$${specimen.hazard.toFixed(2)}</p>
            <button>Add to Cart</button>
        </div>
    `).join("");
}

displaySpecimens();
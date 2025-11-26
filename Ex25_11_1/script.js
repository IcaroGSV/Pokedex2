document.addEventListener('DOMContentLoaded', () => {
    // 1. Selecionar elementos do DOM
    const searchButton = document.getElementById('search-button');
    const pokemonInput = document.getElementById('pokemon-input');
    const pokemonInfoDiv = document.getElementById('pokemon-info');
    
    // Elementos de LISTA e HISTÓRICO
    const historyListDiv = document.getElementById('history-list');
    const pokemonListDiv = document.getElementById('pokemon-list');
    const loadMoreBtn = document.getElementById('load-more-btn');
    
    // Variáveis de Estado
    const searchHistory = [];
    let offset = 0; 
    const limit = 150; 

    // 2. Adicionar um "ouvinte de evento" ao botão de busca
    searchButton.addEventListener('click', () => {
        const pokemonNameOrId = pokemonInput.value.toLowerCase().trim();
        if (pokemonNameOrId) {
            fetchPokemon(pokemonNameOrId);
        } else {
            pokemonInfoDiv.innerHTML = '<p>Por favor, digite o nome ou ID do Pokémon.</p>';
        }
    });
    
    // Listener para cliques no histórico (delegação de eventos)
    historyListDiv.addEventListener('click', (event) => {
        if (event.target.tagName === 'A') {
            event.preventDefault(); 
            const pokemonName = event.target.textContent;
            fetchPokemon(pokemonName.toLowerCase());
        }
    });

    // Função auxiliar para formatar os tipos
    function formatTypes(typesArray) {
        return typesArray
            .map(typeInfo => typeInfo.type.name.charAt(0).toUpperCase() + typeInfo.type.name.slice(1)) 
            .join(', ');
    }

    // 3. Função principal para buscar o Pokémon na API (Individual)
    async function fetchPokemon(query) {
        pokemonInfoDiv.innerHTML = '<p>Carregando...</p>';
        
        try {
            const apiUrl = `https://pokeapi.co/api/v2/pokemon/${query}`;
            const response = await fetch(apiUrl);
            
            if (!response.ok) {
                throw new Error('Pokémon não encontrado!');
            }
            
            const data = await response.json();
            
            // Lógica de Histórico
            const pokemonName = data.name.charAt(0).toUpperCase() + data.name.slice(1);
            if (!searchHistory.some(p => p.toLowerCase() === pokemonName.toLowerCase())) {
                searchHistory.unshift(pokemonName); 
            }
            
            displayHistory();
            displayPokemon(data);

        } catch (error) {
            console.error('Erro ao buscar Pokémon:', error);
            pokemonInfoDiv.innerHTML = `<p style="color: red;">Erro: ${error.message}</p>`;
        }
    }

    // 5. Função para formatar e exibir os dados no HTML (Individual)
    function displayPokemon(pokemon) {
        const types = formatTypes(pokemon.types);

        const htmlContent = `
            <h2>${pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1)} (#${pokemon.id})</h2>
            <img src="${pokemon.sprites.front_default}" alt="${pokemon.name}" />
            <p><strong>Tipo(s):</strong> ${types}</p>
            <p><strong>Altura:</strong> ${pokemon.height / 10} m</p>
            <p><strong>Peso:</strong> ${pokemon.weight / 10} kg</p>
        `;
        
        pokemonInfoDiv.innerHTML = htmlContent;
    }
    
    // 1--- HISTÓRICO
    function displayHistory() {
        if (searchHistory.length === 0) {
            historyListDiv.innerHTML = '<p>Nenhum pokémon foi capturado.</p>';
            return;
        }
        const ul = document.createElement('ul');
        searchHistory.forEach(pokemonName => {
            const li = document.createElement('li');  
            const link = document.createElement('a');
            link.href = "#"; 
            link.textContent = pokemonName;  
            li.appendChild(link);
            ul.appendChild(li);
        });
        
        historyListDiv.innerHTML = '';
        historyListDiv.appendChild(ul);
    }
    displayHistory();

    // 2--- LISTA COMPLETA 
    async function fetchPokemonList(currentOffset = 0) {
        try {
            const apiUrl = `https://pokeapi.co/api/v2/pokemon?limit=${limit}&offset=${currentOffset}`;
            const response = await fetch(apiUrl);
            
            if (!response.ok) {
                throw new Error('Não foi possível carregar a lista de Pokémon.');
            }
            const data = await response.json();

            // 💡 NOVO: Mapeia as requisições para buscar dados completos de cada Pokémon
            const detailedPokemonPromises = data.results.map(p => fetch(p.url).then(res => res.json()));
            
            // Aguarda todas as requisições detalhadas
            const detailedPokemonData = await Promise.all(detailedPokemonPromises);

            displayPokemonList(detailedPokemonData); // Passa os dados detalhados
            
            if (!data.next) {
                 loadMoreBtn.style.display = 'none';
            }
        } catch (error) {
             console.error('Erro ao carregar a lista de Pokémon:', error);
             pokemonListDiv.innerHTML = '<p style="color: red;">Erro ao carregar a lista. Tente novamente.</p>';
        }
    }

    // Exibir a lista de Pokémon
    function displayPokemonList(pokemonArray) {
        pokemonArray.forEach(pokemon => { // 'pokemon' agora contém todos os dados, não apenas nome/url
            const card = document.createElement('div');
            card.classList.add('pokemon-card'); 
            
            const id = pokemon.id;
            const types = formatTypes(pokemon.types); // 💡 NOVO: Formata os tipos

            // 💡 NOVO: Adiciona a tipagem no innerHTML
            card.innerHTML = `
                <img src="${pokemon.sprites.front_default}" alt="${pokemon.name}" width="96" height="96">
                <p style="color: #666; font-size: 0.9em;">#${id}</p>
                <h3>${pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1)}</h3>
                <p><strong>Tipo(s):</strong> ${types}</p> 
            `;
            card.addEventListener('click', () => {
                fetchPokemon(pokemon.name);
            });
            pokemonListDiv.appendChild(card); 
        });
    }

    // Evento do botão "Carregar Mais"
    loadMoreBtn.addEventListener('click', () => {
        offset += limit; 
        fetchPokemonList(offset);
    });

    // CHAMADA INICIAL
    fetchPokemonList(offset);
});
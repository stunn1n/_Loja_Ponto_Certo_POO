// BLOCO A - ELEMENTOS E VARIÁVEIS

const form = document.querySelector("#form-produto");
const corpo = document.querySelector("#corpo-produtos");
const mensagem = document.querySelector("#mensagem");
const campoCodigo = document.querySelector("#codigo");
const campoCategoria = document.querySelector("#categoria_codigo");

let codigoEmEdicao = null;
let produtosAtuais = [];


// BLOCO B - MENSAGENS E COMUNICAÇÃO COM API

function avisar(texto) {
    mensagem.textContent = texto;
}

async function solicitar(caminho, opcoes = {}) {
    const resposta = await fetch(caminho, opcoes);

    if (resposta.status === 204) {
        return null;
    }

    const dados = await resposta.json();

    if (!resposta.ok) {
        const detalhe = dados.detail;

        const texto = Array.isArray(detalhe)
            ? detalhe.map(item => item.msg).join("; ")
            : (typeof detalhe === "string"
                ? detalhe
                : `HTTP ${resposta.status}`);

        throw new Error(texto);
    }

    return dados;
}


// BLOCO C - CARREGAR CATEGORIAS

async function carregarCategorias() {
    const categorias = await solicitar("/categorias");

    campoCategoria.replaceChildren();

    for (const categoria of categorias) {
        const opcao = document.createElement("option");

        opcao.value = categoria.codigo;
        opcao.textContent = categoria.nome;

        campoCategoria.appendChild(opcao);
    }
}


// BLOCO D - CRIAR CÉLULAS DA TABELA

function celula(linha, texto) {
    const td = document.createElement("td");

    td.textContent = String(texto);

    linha.appendChild(td);
}


// BLOCO E - LISTAR PRODUTOS COM EDITAR E EXCLUIR

async function carregarProdutos() {
    try {
        const produtos = await solicitar("/produtos");

        produtosAtuais = produtos;

        corpo.replaceChildren();

        for (const p of produtos) {
            const tr = document.createElement("tr");

            // DADOS DO PRODUTO
            celula(tr, p.codigo);
            celula(tr, p.nome);
            celula(tr, Number(p.preco).toFixed(2));
            celula(tr, p.quantidade);
            celula(tr, p.categoria);

            // CÉLULA DAS AÇÕES
            const tdAcoes = document.createElement("td");

            // BOTÃO EDITAR
            const editar = document.createElement("button");
            editar.textContent = "Editar";
            editar.type = "button";

            editar.addEventListener("click", () => {
                iniciarEdicao(p.codigo);
            });

            tdAcoes.appendChild(editar);

            // BOTÃO EXCLUIR
            const excluir = document.createElement("button");
            excluir.textContent = "Excluir";
            excluir.type = "button";
            excluir.className = "botao-excluir";

            excluir.addEventListener("click", () => {
                excluirProduto(p.codigo);
            });

            tdAcoes.appendChild(excluir);

            // ADICIONAR AÇÕES À LINHA
            tr.appendChild(tdAcoes);

            // ADICIONAR LINHA À TABELA
            corpo.appendChild(tr);
        }

        avisar(`${produtos.length} produto(s) encontrado(s).`);

        await carregarDashboard();

    } catch (erro) {
        avisar(`Falha na listagem: ${erro.message}`);
    }
}


// BLOCO F - CANCELAR EDIÇÃO

function cancelarEdicao() {
    codigoEmEdicao = null;

    form.reset();

    campoCodigo.readOnly = false;

    document.querySelector("#titulo-form").textContent =
        "Cadastrar produto";

    document.querySelector("#salvar").textContent =
        "Cadastrar";
}


// BLOCO G - EDITAR PRODUTO

function iniciarEdicao(codigo) {
    const p = produtosAtuais.find(
        item => item.codigo === codigo
    );

    if (!p) {
        return;
    }

    codigoEmEdicao = p.codigo;

    campoCodigo.value = p.codigo;
    campoCodigo.readOnly = true;

    document.querySelector("#nome").value = p.nome;
    document.querySelector("#preco").value = p.preco;
    document.querySelector("#quantidade").value = p.quantidade;

    campoCategoria.value = p.categoria_codigo;

    document.querySelector("#titulo-form").textContent =
        "Editar produto";

    document.querySelector("#salvar").textContent =
        "Salvar alterações";

    form.scrollIntoView({
        behavior: "smooth"
    });
}


// BLOCO H - CADASTRAR E ATUALIZAR (POST E PUT)

form.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const dados = {
        nome: document.querySelector("#nome").value.trim(),
        preco: Number(document.querySelector("#preco").value),
        quantidade: Number(document.querySelector("#quantidade").value),
        categoria_codigo: Number(campoCategoria.value)
    };

    try {
        if (codigoEmEdicao === null) {

            // CADASTRAR NOVO PRODUTO
            dados.codigo = Number(campoCodigo.value);

            await solicitar("/produtos", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(dados)
            });

        } else {

            // ATUALIZAR PRODUTO EXISTENTE
            await solicitar(`/produtos/${codigoEmEdicao}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(dados)
            });
        }

        cancelarEdicao();

        await carregarProdutos();

    } catch (erro) {
        avisar(`Não foi possível salvar: ${erro.message}`);
    }
});


// BLOCO I - EXCLUIR PRODUTO (DELETE)

async function excluirProduto(codigo) {
    if (!confirm(`Excluir o produto ${codigo}?`)) {
        return;
    }

    try {
        await solicitar(`/produtos/${codigo}`, {
            method: "DELETE"
        });

        if (codigoEmEdicao === codigo) {
            cancelarEdicao();
        }

        await carregarProdutos();

    } catch (erro) {
        avisar(`Não foi possível excluir: ${erro.message}`);
    }
}


// BLOCO J - EVENTOS DOS BOTÕES

document.querySelector("#cancelar")
    .addEventListener("click", cancelarEdicao);

document.querySelector("#atualizar")
    .addEventListener("click", carregarProdutos);


// BLOCO K - INICIAR O SISTEMA

async function iniciar() {
    try {
        await carregarCategorias();
        await carregarProdutos();

    } catch (erro) {
        avisar(`Erro ao iniciar: ${erro.message}`);
    }
}

iniciar();

// BLOCO L - DASHBOARD

const graficoCategorias = document.querySelector("#grafico-categorias");
const graficoProdutos = document.querySelector("#grafico-produtos");
const filtros = document.querySelector("#filtros-categoria");
const tituloGrafico = document.querySelector("#titulo-grafico-produtos");

const LIMITE_BAIXO = 5;
let listaCategorias = [];
let categoriaDoGrafico = null;


function linhaGrafico(nome, valor, maximo, baixo) {
    const linha = document.createElement("div");
    linha.className = "linha-grafico";

    const rotulo = document.createElement("span");
    rotulo.textContent = nome;

    const trilho = document.createElement("div");
    trilho.className = "trilho";

    const barra = document.createElement("div");
    barra.className = baixo ? "barra baixa" : "barra";
    barra.style.width = maximo > 0
        ? `${(valor / maximo) * 100}%`
        : "0%";
    trilho.appendChild(barra);

    const numero = document.createElement("strong");
    numero.textContent = valor;
    if (baixo) {
        numero.className = "vermelho";
    }

    linha.append(rotulo, trilho, numero);
    return linha;
}

async function carregarGraficoCategorias() {
    const dados = await solicitar("/dashboard/categorias");
    const maximo = Math.max(...dados.map(item => item.unidades));

    graficoCategorias.replaceChildren();

    for (const item of dados) {
        graficoCategorias.appendChild(
            linhaGrafico(item.nome, item.unidades, maximo, false)
        );
    }
}


async function carregarGraficoProdutos() {
    graficoProdutos.replaceChildren();

    if (categoriaDoGrafico === null) {
        tituloGrafico.textContent = "";
        return;
    }

    const dados = await solicitar(
        `/dashboard/categorias/${categoriaDoGrafico.codigo}`
    );

    tituloGrafico.textContent =
        `Produtos de ${categoriaDoGrafico.nome}`;

    if (dados.length === 0) {
        graficoProdutos.textContent =
            "Nenhum produto nesta categoria.";
        return;
    }

    const maximo = Math.max(...dados.map(item => item.quantidade));

    for (const item of dados) {
        graficoProdutos.appendChild(
            linhaGrafico(
                item.nome,
                item.quantidade,
                maximo,
                item.quantidade < LIMITE_BAIXO
            )
        );
    }
}

function desenharFiltros() {
    filtros.replaceChildren();

    for (const categoria of listaCategorias) {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.textContent = categoria.nome;

        if (categoriaDoGrafico
            && categoriaDoGrafico.codigo === categoria.codigo) {
            botao.className = "ativo";
        }

        botao.addEventListener("click", async () => {
            categoriaDoGrafico = categoria;
            desenharFiltros();
            await carregarGraficoProdutos();
        });

        filtros.appendChild(botao);
    }
}


async function carregarDashboard() {
    try {
        await carregarGraficoCategorias();

        if (listaCategorias.length === 0) {
            listaCategorias = await solicitar("/categorias");
            categoriaDoGrafico = listaCategorias[0] || null;
            desenharFiltros();
        }

        await carregarGraficoProdutos();

    } catch (erro) {
        avisar(`Falha no dashboard: ${erro.message}`);
    }
}
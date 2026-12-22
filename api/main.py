
from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field, field_validator

from categoria import Categoria
#from estoque_service import EstoqueService
from repositorio_mysql import RepositorioMySQL
from produto import Produto

from pathlib import Path
from fastapi.staticfiles import StaticFiles


app = FastAPI(title="Loja Ponto Certo")

class ProdutoEntrada(BaseModel):
    codigo: int = Field(gt=0)
    nome: str = Field(min_length=1)
    preco: float = Field(ge=0)
    quantidade: int = Field(ge=0)
    categoria_codigo: int = Field(gt=0)

class ProdutoAtualizacao(BaseModel):
    nome: str = Field(min_length=1)
    preco: float = Field(ge=0)
    quantidade: int = Field(ge=0)
    categoria_codigo: int = Field(gt=0)


estoque = RepositorioMySQL()

def produto_para_dict(produto):
    return {
        "codigo": produto.codigo,
        "nome": produto.nome,
        "preco": produto.preco,
        "quantidade": produto.quantidade,
        "categoria": produto.categoria.nome,
        "categoria_codigo": produto.categoria.codigo,
    }

@app.get("/")
def inicio():
    return {"mensagem": "Loja Ponto Certo online"}

@app.get("/saude")
def verificar_saude():
    return {"status": "ok", "sistema": "Ponto Certo"}

@app.get("/sobre")
def sobre():
    return {
        "loja": "Loja Ponto Certo",
        "versao": "1.0",
        "desenvolvedor": "Possidonio Neto"
    }

@app.get("/produtos")
def listar_produtos():
    resposta = []
    for produto in estoque.listar():
        resposta.append(produto_para_dict(produto))
    return resposta


@app.post("/produtos", status_code=status.HTTP_201_CREATED)
def cadastrar_produto(dados: ProdutoEntrada):

    # 1. Verificar se a categoria existe
    categorias_banco = {c.codigo: c for c in estoque.listar_categorias()}
    categoria = categorias_banco.get(dados.categoria_codigo)

    if categoria is None:
        raise HTTPException(
            status_code=400,
            detail="Categoria inválida"
        )

    # 2. Verificar se o nome já está cadastrado
    if estoque.nome_ja_existe(dados.nome):
        raise HTTPException(
            status_code=409,
            detail="Nome já cadastrado"
        )

    # 3. Criar o produto e cadastrá-lo
    try:
        novo = Produto(
            dados.nome,
            dados.preco,
            dados.quantidade,
            dados.codigo,
            categoria
        )

        estoque.cadastrar(novo)

    # 4. Tratar possíveis erros
    except ValueError as erro:
        codigo_http = (
            409 if "já cadastrado" in str(erro)
            else 400
        )

        raise HTTPException(
            status_code=codigo_http,
            detail=str(erro)
        ) from erro

    # 5. Retornar o produto cadastrado
    return produto_para_dict(novo)

@app.get("/produtos/{codigo}")
def buscar_produto(codigo: int):
    try:
        produto = estoque.buscar(codigo)
    except ValueError as erro:
        raise HTTPException(
            status_code=404,
            detail=str(erro)
        ) from erro
    return produto_para_dict(produto)


@app.get("/produtos/{codigo}")
def buscar_produto(codigo: int):
    try:
        produto = estoque.buscar(codigo)
    except ValueError as erro:
        raise HTTPException(
            status_code=404,
            detail=str(erro)
        ) from erro
    return produto_para_dict(produto)

@app.put("/produtos/{codigo}")
def atualizar_produto(codigo: int, dados: ProdutoAtualizacao):

    # 1. Verificar se o produto existe
    try:
        estoque.buscar(codigo)

    except ValueError as erro:
        raise HTTPException(
            status_code=404,
            detail=str(erro)
        ) from erro

    # 2. Verificar se a categoria existe
    categorias_banco = {c.codigo: c for c in estoque.listar_categorias()}
    categoria = categorias_banco.get(dados.categoria_codigo)

    if categoria is None:
        raise HTTPException(
            status_code=400,
            detail="Categoria inválida"
        )

    # 3. Verificar se o nome pertence a outro produto
    if estoque.nome_ja_existe(
        dados.nome,
        ignorar_codigo=codigo
    ):
        raise HTTPException(
            status_code=409,
            detail="Nome já cadastrado"
        )

    # 4. Criar o produto atualizado
    atualizado = Produto(
        dados.nome,
        dados.preco,
        dados.quantidade,
        codigo,
        categoria
    )

    # 5. Salvar a atualização
    estoque.atualizar(atualizado)

    # 6. Devolver o produto atualizado
    return produto_para_dict(atualizado)

@app.delete(
    "/produtos/{codigo}",
    status_code=status.HTTP_204_NO_CONTENT)
def excluir_produto(codigo: int):
    try:
        estoque.remover(codigo)
    except ValueError as erro:
        raise HTTPException(404, str(erro)) from erro

@app.get("/categorias")
def listar_categorias():
    return [
        {
            "codigo": categoria.codigo,
            "nome": categoria.nome,
        }
        for categoria in estoque.listar_categorias()
    ]


@app.get("/dashboard/categorias")
def dashboard_categorias():
    return estoque.total_por_categoria()


@app.get("/dashboard/categorias/{codigo}")
def dashboard_produtos_da_categoria(codigo: int):
    categorias_banco = {c.codigo: c for c in estoque.listar_categorias()}

    if codigo not in categorias_banco:
        raise HTTPException(
            status_code=404,
            detail="Categoria não encontrada"
        )

    return estoque.produtos_da_categoria(codigo)


@app.get("/resumo")
def resumo_estoque():
    produtos = estoque.listar()
    return {
        "total_produtos": len(produtos),
        "total_unidades": sum(p.quantidade for p in produtos),
        "valor_total": round(
            sum(p.valor_total() for p in produtos), 2
        ),
    }

# Disponibilizar a pasta frontend na URL /app/
PASTA_FRONTEND = Path(__file__).resolve().parent.parent / "frontend"
app.mount(
    "/app",
    StaticFiles(directory=str(PASTA_FRONTEND), html=True),
    name="frontend",
)
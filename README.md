[README.md](https://github.com/user-attachments/files/36732204/README.md)
# Loja Ponto Certo

Sistema web de controle de estoque para uma loja de departamentos. Permite cadastrar e gerenciar produtos por categoria e acompanhar o estoque em um dashboard, com destaque para os produtos com poucas unidades.

## Funcionalidades

- **CRUD de produtos:** cadastrar, listar, editar e excluir, com validação dos dados e mensagens de erro claras (nome ou código repetido, categoria inexistente, valores inválidos).
- **Categorias no banco de dados:** as categorias ficam no MySQL e alimentam o formulário e os filtros do site.
- **Dashboard de estoque:**
  - gráfico com o total de unidades de cada categoria;
  - gráfico com os produtos da categoria escolhida por botões de filtro;
  - barras em **vermelho** para produtos com menos de 5 unidades.

## Tecnologias

- Python e FastAPI (API)
- MySQL, com `mysql-connector-python`
- HTML, CSS e JavaScript (interface)
- `python-dotenv` (configuração por variáveis de ambiente)

## Rotas da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/produtos` | Lista os produtos |
| GET | `/produtos/{codigo}` | Busca um produto |
| POST | `/produtos` | Cadastra um produto |
| PUT | `/produtos/{codigo}` | Atualiza um produto |
| DELETE | `/produtos/{codigo}` | Exclui um produto |
| GET | `/categorias` | Lista as categorias |
| GET | `/resumo` | Total de produtos, unidades e valor do estoque |
| GET | `/dashboard/categorias` | Total de unidades de cada categoria |
| GET | `/dashboard/categorias/{codigo}` | Produtos e quantidades de uma categoria |

## Estrutura do projeto

```
.
├── api/main.py             # rotas da API
├── frontend/               # index.html, app.js e style.css
├── banco.py                # conexão com o MySQL
├── categoria.py            # classe Categoria
├── produto.py              # classe Produto
├── repositorio_mysql.py    # consultas SQL
├── requirements.txt



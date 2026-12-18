# Doce Camada

Plataforma web para configuração e pré-reserva de bolos personalizados.

Projeto desenvolvido no âmbito da unidade curricular de Programação II,
da Licenciatura em Multimédia do Instituto Superior Miguel Torga.

## Autores

- André Martins - 13413
- David Reis - 13444

## Docente

Frederico Fonseca

## Ano letivo

2026/2027

## Funcionalidades

### Cliente

- Registo e autenticação
- Configuração de bolos personalizados
- Pré-visualização dinâmica do bolo
- Cálculo automático do preço
- Gestão de bolos guardados
- Criação e acompanhamento de pré-reservas
- Consulta do calendário de levantamentos
- Gestão dos dados pessoais

### Administrador

- Gestão de componentes e preços
- Gestão de utilizadores
- Gestão de pré-reservas
- Atualização do estado das encomendas
- Consulta do calendário de levantamentos

## Tecnologias utilizadas

- HTML
- CSS
- JavaScript
- Bootstrap
- Node.js
- Express
- EJS
- PostgreSQL

## Estrutura do projeto

O projeto segue a arquitetura MVC (Model-View-Controller).

| Pasta | Descrição |
|---|---|
| config | Configuração da base de dados |
| controllers | Tratamento dos pedidos |
| models | Acesso aos dados e regras de negócio |
| views | Templates EJS |
| routes | Definição das rotas |
| middleware | Sessões, permissões e tratamento de erros |
| public | Ficheiros CSS e JavaScript |
| dados | Histórico local das pré-reservas |

## Instalação

É necessário ter o Node.js e o PostgreSQL instalados.

### 1. Clonar o repositório

```bash
git clone https://github.com/Zord3030/Doce-Camada.git
```

### 2. Aceder à pasta do projeto

```bash
cd Doce-Camada
```

### 3. Instalar as dependências

```bash
npm install
```

### 4. Configurar a base de dados

Preparar a base de dados PostgreSQL com a estrutura do projeto.

Criar um ficheiro .env na raiz do projeto e preencher as
seguintes variáveis:

```env
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=
PGDATABASE=
PALAVRA_PASSE_PADRAO=
```

### 5. Executar a aplicação

```bash
npm start
```

Aceder através do navegador:

http://localhost:3000
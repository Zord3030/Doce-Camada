# Doce Camada

Plataforma web para criar bolos personalizados e pedir uma pré-reserva para levantamento.

Projeto de Programação II da Licenciatura em Multimédia do Instituto Superior Miguel Torga, ano letivo 2026/2027.

- **Autores** André Martins (13413) e David Reis (13444)
- **Docente** Frederico Fonseca

## Instalação local

A configuração de referência usa Node.js 24 com npm e PostgreSQL 18 com o cliente `psql`. O navegador precisa de acesso à Internet para carregar o Bootstrap através do CDN.

### 1. Obter o projeto e instalar as dependências

```bash
git clone https://github.com/Zord3030/Doce-Camada.git
cd Doce-Camada
npm ci
```

### 2. Preparar uma base de dados de demonstração

Para uma instalação nova, cria uma base vazia chamada `doce_camada_demo` no pgAdmin.

- [estrutura.sql](database/estrutura.sql) cria as tabelas, relações e restrições. Usa o cliente `psql` do PostgreSQL 18 porque o ficheiro inclui comandos próprios deste cliente, como `\restrict`.
- [dados.sql](database/dados.sql) adiciona 21 componentes e duas contas fictícias. A importação é interrompida se já existirem utilizadores ou componentes.

Apenas numa instalação nova, executa estes comandos na raiz do projeto com o psql disponível no terminal. Ajusta o utilizador se necessário.

```sh
psql -U postgres -d doce_camada_demo -v ON_ERROR_STOP=1 -f database/estrutura.sql
psql -U postgres -d doce_camada_demo -v ON_ERROR_STOP=1 -f database/dados.sql
```

### 3. Configurar o ficheiro .env

Cria um ficheiro chamado `.env` na mesma pasta que `app.js`. Adapta as credenciais do PostgreSQL e escolhe uma palavra-passe temporária para as reposições.

```dotenv
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=SUBSTITUIR_PELA_SENHA_DO_POSTGRESQL
PGDATABASE=doce_camada_demo
PALAVRA_PASSE_PADRAO=SUBSTITUIR_POR_UMA_SENHA_TEMPORARIA
```

A variável `PALAVRA_PASSE_PADRAO` é usada quando o administrador repõe a palavra-passe de um cliente. Escolhe um valor diferente de `demo1234`. No próximo acesso, o cliente terá de definir uma nova palavra-passe.

Mantém o ficheiro `.env` fora do Git. As variáveis `PORT` e `SESSION_SECRET` são opcionais. Por omissão, a aplicação usa a porta 3000 e gera um segredo de sessão ao arrancar.

### 4. Iniciar a aplicação

```bash
npm start
```

Abre [http://localhost:3000](http://localhost:3000). Durante o desenvolvimento, podes usar `npm run dev` para reiniciar o servidor automaticamente quando o código muda.

## Contas de demonstração

Estas contas ficam disponíveis após a importação de `database/dados.sql`.

| Perfil | Email | Palavra-passe |
| --- | --- | --- |
| Cliente | cliente@doce.test | demo1234 |
| Administrador | admin@doce.test | demo1234 |

**Utilização exclusivamente académica e local.** A versão 4.2 guarda palavras-passe em texto simples na coluna `password_hash`. Utiliza apenas dados fictícios e palavras-passe que não uses noutros serviços.

## Funcionalidades

### Visitante

- Explorar nove combinações de bolos e filtrar por sabor quando todos os componentes estão disponíveis.
- Escolher o tamanho, até quatro camadas de massa, recheios opcionais, cobertura, decorações e velas com até três algarismos.
- Acompanhar a pré-visualização e o preço enquanto configura o bolo.
- Recuperar um rascunho guardado no mesmo navegador.

### Cliente

- Criar uma conta, editar os dados pessoais e desativar a conta.
- Guardar, editar, duplicar e eliminar bolos. A edição e a eliminação ficam bloqueadas enquanto existir uma pré-reserva ativa.
- Rever a composição, o preço, a data e as observações antes de enviar o pedido.
- Acompanhar o estado do pedido e consultar o calendário de levantamentos.
- Cancelar pedidos pendentes ou aceites e ocultar os cancelados do histórico pessoal.

O dia de levantamento deve começar pelo menos 48 horas após o pedido, à meia-noite de Lisboa. Por exemplo, para um pedido feito numa segunda-feira às 15h, a primeira data disponível é quinta-feira.

### Administrador

- Gerir componentes, preços e disponibilidade.
- Desativar e reativar contas de clientes e repor palavras-passe.
- Consultar a composição dos bolos e o calendário de levantamentos.
- Atualizar os pedidos pela sequência **Pendente → Aceite → Em preparação → Por entregar → Entregue**.
- Cancelar pedidos antes da entrega e eliminar definitivamente pedidos cancelados, mediante confirmação. Os pedidos ocultados pelo cliente continuam disponíveis na administração.

## Estrutura do projeto

A aplicação segue a arquitetura MVC. O servidor usa Node.js, Express e PostgreSQL. As páginas usam EJS, HTML, CSS, Bootstrap e JavaScript. O desenho do bolo é feito em Canvas.

| Caminho | Função |
| --- | --- |
| `app.js` | Configuração e arranque do servidor |
| `config/` | Configuração da ligação ao PostgreSQL |
| `database/` | Estrutura SQL e dados de demonstração |
| `routes/` | Encaminhamento dos pedidos HTTP |
| `controllers/` | Tratamento dos pedidos e preparação das respostas |
| `models/` | Regras de negócio e acesso aos dados |
| `views/` | Páginas EJS e elementos reutilizáveis |
| `middleware/` | Sessões, permissões e tratamento de erros |
| `public/` | Estilos e JavaScript executado no navegador |
| `dados/` | Ficheiros JSON locais com o histórico complementar, excluídos do Git |

## Histórico e pré-reservas na V4.4

O preço guardado é uma estimativa. Antes de reservar, a ficha mostra o total atual. O servidor verifica novamente o preço e a disponibilidade dos componentes ao receber o pedido.

Para preservar o histórico, faz uma cópia privada da base de dados e da pasta `dados/historico/` com o servidor parado. Restaura ambos em conjunto. Os ficheiros JSON guardam a composição original, os pedidos ocultos e os bolos arquivados. A V4.4 mantém o formato da V4.3 e ignora os antigos nomes de ficheiro com hash. Sem os ficheiros atuais, pode aparecer a composição atual do bolo e podem reaparecer registos ocultos.

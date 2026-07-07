# PRENSE - Presença Universitária 

O **PRENSE** é um sistema de chamadas inteligentes voltado para o ambiente acadêmico que simplifica e moderniza o registro de presença em salas de aula. 

Originalmente concebido como um protótipo focado em *frontend*, o projeto evoluiu para uma aplicação completa com persistência de dados em banco real e comunicação bidirecional instantânea, mitigando fraudes por meio de tecnologia de QR Code dinâmico. Apesar de ainda ser um protótipo não funcional, faltando funcionalidades básicas como o cadastramento de usuários.

## 🚀 Funcionalidades Principais

* **Dashboard de Controle:** Criação de novas sessões de chamada especificando disciplina e turma.
* **QR Code Dinâmico e Único:** O QR Code atualiza-se automaticamente na tela a cada nova presença registrada, impedindo que alunos compartilhem fotos do código com colegas ausentes.
* **Monitoramento em Tempo Real:** Contador de presenças atualizado instantaneamente na tela do professor sem necessidade de recarregar a página (F5).
* **Histórico Completo com Fallback:** Listagem de chamadas anteriores integrada ao banco de dados, exibindo dados acadêmicos cruciais como o nome do aluno, horário exato da presença e número de matrícula. Inclui suporte a dados legados simulados.
* **Registro de Encerramento:** Captura automática do timestamp exato em que o professor finalizou a chamada.

## 🛠️ Tecnologias Utilizadas

* **React + Vite:** Ambiente de desenvolvimento rápido e componentização.
* **TypeScript:** Tipagem estática para maior segurança e manutenibilidade do código.
* **TanStack Router:** Gerenciamento de rotas robusto e fortemente tipado.
* **Supabase (PostgreSQL):** Banco de dados relacional para persistência e autenticação de requisições.
* **Supabase Realtime (WebSockets):** Transmissão de eventos de inserção e atualização de dados em tempo real.
* **Tailwind CSS + Shadcn/ui:** Estilização moderna, responsiva e acessível.

## 💻 Como Abrir e Executar o Projeto

Para rodar este projeto localmente na sua máquina, siga as etapas abaixo:

### Pré-requisitos
Antes de começar, você vai precisar ter instalado em seu computador:
* [Node.js](https://nodejs.org/) (Recomendado a versão LTS)
* Um editor de código (como o [VS Code](https://code.visualstudio.com/))
* Uma conta ativa no [Supabase](https://supabase.com/) (caso queira conectar à sua própria instância do banco de dados)

* ### Passos para Execução

1. **Abra o projeto no VS Code:**
   Navegue até a pasta do projeto e abra o terminal integrado (`Ctrl + '`).

2. **Instale as dependências do sistema:**
   Execute o comando abaixo para baixar as bibliotecas necessárias listadas no `package.json`:
   ```bash
   npm install

3. **Configure as Variáveis de Ambiente:**
   Na raiz do projeto, crie um arquivo chamado .env. Adicione suas credenciais do Supabase obtidas no painel do projeto (Project Settings > API):
   ```bash
   SUPABASE_PROJECT_ID=
   SUPABASE_PUBLISHABLE_KEY=
   VITE_SUPABASE_PROJECT_ID=
   VITE_SUPABASE_PUBLISHABLE_KEY=
   VITE_SUPABASE_URL=sua_url_aqui
   VITE_SUPABASE_ANON_KEY=sua_chave_anon_aqui

4. **Inicie o servidor de desenvolvimento:**
   Para rodar o projeto localmente, execute:
      ```bash
      npm run dev

5. **Acesse a aplicação:**
Após iniciar o servidor, o terminal exibirá um endereço local. Copie e cole no seu navegador, ou clique diretamente segurando a tecla `Ctrl`
   ```bash
   http://localhost:5173/ 


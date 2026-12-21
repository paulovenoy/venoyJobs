<div align="center">

# 💙 venoyJobs
### Currículos profissionais, do primeiro rascunho ao PDF.

Editor visual com prévia A4, importação de documentos e modelos para diferentes trajetórias profissionais.

[**Abrir o venoyJobs ↗**](https://paulovenoy.github.io/venoyJobs/)

<img src="preview/desktop.png" alt="Editor venoyJobs com dados pessoais e prévia A4" width="100%" />

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white&labelColor=0B0F17)
![CSS](https://img.shields.io/badge/CSS-1572B6?style=for-the-badge&logo=css&logoColor=white&labelColor=0B0F17)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black&labelColor=0B0F17)
![Cloudflare](https://img.shields.io/badge/Workers_%2B_D1-F38020?style=for-the-badge&logo=cloudflare&logoColor=white&labelColor=0B0F17)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-0052FF?style=for-the-badge&logo=github&logoColor=white&labelColor=0B0F17)

</div>

---

## ✨ A experiência

O **venoyJobs** reúne conteúdo e apresentação em uma mesma tela. Preencha sua experiência, ajuste o visual e acompanhe a composição do currículo enquanto edita. O projeto combina a identidade azul da Venoy Studio com as fontes Outfit e Plus Jakarta Sans.

| Recurso | O que você pode fazer |
| --- | --- |
| Editor por seções | Organizar dados pessoais, experiências, formação, objetivos, habilidades, idiomas e certificações |
| Prévia A4 | Conferir o resultado, ajustar o zoom e editar diretamente na folha |
| Importação | Carregar PDF, DOCX, TXT e imagens com extração de texto por OCR |
| Personalização | Escolher modelo, cor, tipografia e elementos gráficos |
| PDF | Exportar pelo diálogo de impressão do navegador |
| Backup JSON | Guardar e restaurar o conteúdo do currículo |
| Salvamento local | Retomar o trabalho no mesmo navegador |
| Planos VIP | Acessar modelos adicionais e selo de assinante com licença ativa |

## 🎨 Modelos

**Gratuitos** — Atlas, Gazeta, Linha, Terracota, Executivo Azul, Editorial e Moderno Compacto.

**VIP** — Venoy, Acervo, Prisma, Midnight Executive, Minimalista Suíço, Criativo Studio e Saúde & Acadêmico.

A galeria permite comparar os estilos e visualizar modelos VIP. A exportação dos modelos VIP depende de uma licença ativa.

## 💎 Planos e Pix

<img src="preview/planos.png" alt="Tela de planos vitalícios do venoyJobs" width="100%" />

| Plano | Valor exibido |
| --- | --- |
| Start Vitalício | R$ 7,90 |
| Pro Vitalício | R$ 13,90 |
| Carreira Plus Vitalício | R$ 20,90 |
| Studio Master Vitalício | R$ 34,90 |

Os preços são definidos no servidor. Na implementação atual, os quatro planos habilitam o conjunto VIP. A API cria a cobrança na Atenas Pay e consulta seu status para liberar o acesso. O selo identifica a licença de assinante VIP.

**Recuperação de acesso** — guarde o código apresentado na compra. Ele permite recuperar a licença pelo botão **Recuperar Acesso** na tela de planos.

## 🚀 Como usar

1. Abra o site e escolha entre preencher o modelo, começar em branco ou importar um documento.
2. Revise os dados e organize as seções do currículo.
3. Explore a aba **Design** para escolher um modelo e personalizar a apresentação.
4. Confira a prévia e selecione **Salvar PDF**.
5. Use **Arquivo → Exportar Backup** para guardar uma cópia editável.

O currículo fica salvo no armazenamento local do navegador. Exportar um backup permite levá-lo para outro dispositivo. Revise o texto extraído por OCR antes de usar o documento final.

## 🧩 Arquitetura

| Camada | Implementação |
| --- | --- |
| Interface | HTML, CSS e módulos JavaScript |
| Tipografia | Fontes locais Outfit e Plus Jakarta Sans |
| Leitura de arquivos | PDF.js, Mammoth e Tesseract.js carregados por CDN |
| API e banco | Cloudflare Workers e D1 |
| Cobranças | Atenas Pay |
| Publicação da interface | GitHub Pages, branch main |

O navegador chama a API no Cloudflare Worker. O Worker registra pedidos no D1 e consulta a Atenas Pay para verificar pagamentos. O conteúdo do currículo permanece no navegador.

## 📂 Organização

    venoyJobs/
    ├── index.html             Interface e diálogos
    ├── app.js                 Editor, prévia e integração com a API
    ├── parser.js              Importação de documentos
    ├── template-data.js       Modelo inicial e currículo em branco
    ├── styles.css             Interface, modelos e impressão
    ├── fonts/                 Fontes locais e licenças
    ├── backend/
    │   ├── worker.mjs         Rotas da API
    │   ├── atenas.mjs         Integração Pix e preços
    │   └── schema.sql         Estrutura de pedidos e licenças
    ├── preview/               Capturas reais da interface
    └── wrangler.json          Configuração do Worker e do D1

## 💻 Executar localmente

Com Git e Python instalados, execute os comandos abaixo.

    git clone https://github.com/paulovenoy/venoyJobs.git
    cd venoyJobs
    python -m http.server 8000

Abra **http://localhost:8000**. O editor estático funciona localmente. Para testar compras, configure uma API de desenvolvimento e ajuste a origem permitida no Worker.

### Publicar sua própria API

Com Node.js e uma conta Cloudflare, autentique e crie um banco D1.

    npx wrangler login
    npx wrangler d1 create venoyjobs

Atualize **account_id** e os identificadores do banco em **wrangler.json** com os dados da sua conta. Depois execute a configuração remota.

    npx wrangler d1 execute venoyjobs --remote --file backend/schema.sql
    npx wrangler deploy
    npx wrangler secret put ATENAS_API_KEY

Atualize **API_BASE** em **app.js** com a URL do Worker e a constante **origin** em **backend/worker.mjs** com a origem da sua interface. Configure a chave da Atenas Pay como segredo do Worker.

Os arquivos de ambiente e a pasta de trabalho do Wrangler estão no .gitignore. Cada licença utiliza um código privado de acesso.

## 📌 Estado do projeto

- Editor, galeria, importação, exportação e infraestrutura publicados.
- Geração de Pix e QR Code testada na integração publicada.
- Licenças VIP concedidas administrativamente verificadas na API.
- Confirmação e liberação após pagamento real aguardando validação ponta a ponta.
- Conteúdo do modelo privado original indisponível nesta versão.

---

<div align="center">
<sub>Desenvolvido com 💙 por <a href="https://github.com/paulovenoy"><b>Paulo Venoy</b></a> · Venoy Studio</sub>
</div>


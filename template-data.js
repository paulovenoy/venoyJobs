export function createDefaultTemplate() {
  return {
    meta: {
      template: 'executivo',
      accentColor: '#0052ff',
      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      displayFont: "'Outfit', system-ui, sans-serif",
      fontSizeScale: 1
    },
    sectionsConfig: {
      experience: { visible: true, title: 'Experiência profissional' },
      education: { visible: true, title: 'Educação' },
      objectives: { visible: true, title: 'Objetivo profissional' },
      skills: { visible: true, title: 'Habilidades' },
      languages: { visible: true, title: 'Idiomas' },
      certifications: { visible: true, title: 'Certificações' },
      interests: { visible: true, title: 'Interesses' }
    },
    personal: {
      firstName: 'MARIANA',
      lastName: 'ALMEIDA',
      headline: 'ANALISTA ADMINISTRATIVA | ATENDIMENTO E GESTÃO',
      phone: '(11) 99999-0000',
      email: 'mariana.almeida@email.com',
      location: 'São Paulo - SP',
      birthDate: '',
      photo: '',
      summary:
        'Profissional organizada e orientada a resultados, com experiência em rotinas administrativas, atendimento ao cliente, controle de planilhas e suporte comercial. Facilidade em comunicação, resolução de problemas e trabalho em equipe.'
    },
    experiences: [
      {
        id: 'exp-default-1',
        role: 'Assistente Administrativo e Comercial',
        company: 'EMPRESA EXEMPLO LTDA',
        startDate: 'Março 2024',
        endDate: 'Atual',
        bullets: [
          'Atendimento consultivo a clientes via WhatsApp, telefone e presencialmente.',
          'Controle de planilhas financeiras, emissão de pedidos e acompanhamento de entregas.',
          'Organização de agenda, documentos internos e suporte direto à gerência.'
        ]
      },
      {
        id: 'exp-default-2',
        role: 'Atendimento ao Cliente e Caixa',
        company: 'COMÉRCIO CENTRAL',
        startDate: 'Janeiro 2022',
        endDate: 'Fevereiro 2024',
        bullets: [
          'Recebimento de pagamentos (PIX, cartão e dinheiro) e fechamento diário de caixa.',
          'Apoio na organização de estoque e reposição de produtos.'
        ]
      }
    ],
    education: [
      {
        id: 'edu-default-1',
        degree: 'Tecnólogo em Gestão Comercial',
        institution: 'Universidade Exemplo',
        startDate: '2022',
        endDate: '2024',
        details: ['Concluído']
      }
    ],
    objectives: [
      {
        id: 'obj-default-1',
        title: 'Administração e Atendimento',
        description:
          'Contribuir com eficiência na organização de processos administrativos, atendimento humanizado ao cliente e apoio às metas comerciais da empresa.'
      }
    ],
    skills: [
      'Atendimento ao Cliente',
      'Pacote Office e Planilhas',
      'Comunicação Assertiva',
      'Organização de Rotinas',
      'Operação de Caixa e PIX',
      'Gestão de Tempo'
    ],
    languages: ['Português – nativo', 'Inglês – intermediário'],
    certifications: [
      'Excel Aplicado a Negócios',
      'Atendimento de Alta Performance'
    ],
    interests: ['Gestão', 'Tecnologia', 'Leitura', 'Voluntariado']
  };
}

export function createBlankTemplate() {
  return {
    meta: {
      template: 'executivo',
      accentColor: '#0052ff',
      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      displayFont: "'Outfit', system-ui, sans-serif",
      fontSizeScale: 1
    },
    sectionsConfig: {
      experience: { visible: true, title: 'Experiência profissional' },
      education: { visible: true, title: 'Educação' },
      objectives: { visible: true, title: 'Objetivo profissional' },
      skills: { visible: true, title: 'Habilidades' },
      languages: { visible: true, title: 'Idiomas' },
      certifications: { visible: true, title: 'Certificações' },
      interests: { visible: true, title: 'Interesses' }
    },
    personal: {
      firstName: 'SEU',
      lastName: 'NOME',
      headline: 'CARGO OU ÁREA DE ATUAÇÃO',
      phone: '(00) 00000-0000',
      email: 'seuemail@exemplo.com',
      location: 'Cidade - UF',
      birthDate: '',
      photo: '',
      summary:
        'Resumo profissional objetivo destacando suas principais experiências, competências e resultados.'
    },
    experiences: [
      {
        id: 'exp-new-1',
        role: 'Cargo Ocupado',
        company: 'Nome da Empresa',
        startDate: 'Jan 2024',
        endDate: 'Atual',
        bullets: ['Descreva sua principal responsabilidade ou conquista aqui.']
      }
    ],
    education: [
      {
        id: 'edu-new-1',
        degree: 'Curso / Formação',
        institution: 'Instituição de Ensino',
        startDate: '2022',
        endDate: '2026',
        details: []
      }
    ],
    objectives: [],
    skills: ['Comunicação', 'Organização', 'Trabalho em equipe'],
    languages: ['Português – nativo'],
    certifications: [],
    interests: []
  };
}

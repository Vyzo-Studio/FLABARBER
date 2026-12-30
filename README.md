# FlaBarber — projeto conceitual

Projeto de portfólio da **VYZO Studio**: site de barbearia com agendamento online e painel administrativo.
Marca, pessoas, preços, endereço e contatos são **fictícios**.

## Modo demonstração

Não há servidor. `demo-backend.js` simula o banco de dados no navegador, com dados de exemplo
que são recriados a cada dia. O que o visitante agenda no site aparece no painel (`admin.html`),
que abre sem senha. Arquitetura pensada para Supabase (RPCs), substituída aqui pela simulação.

## Recursos

- Agendamento por serviço, profissional, dia e horário, sem conflito de agenda
- Painel: confirmações, pagamentos divididos, estornos, bloqueios, caixa e relatórios
- Personalização de serviços, equipe, galeria, cores e horários
- Cinco idiomas, tema claro/escuro e layout responsivo

## Testes

`for t in tests/*.test.cjs; do node "$t"; done`

## Fotos

Fotos do Unsplash, sob a [Licença Unsplash](https://unsplash.com/license) (uso gratuito, inclusive comercial; não é domínio público). São carregadas direto de `images.unsplash.com`:

- https://images.unsplash.com/photo-1792523227995-9ac04cf1d94d
- https://images.unsplash.com/photo-1792523377160-73a7277fe965
- https://images.unsplash.com/photo-1669568921948-f0346e0ee73e
- https://images.unsplash.com/photo-1503951914875-452162b0f3f1
- https://images.unsplash.com/photo-1773904215697-e6c21fc27ac2
- https://images.unsplash.com/photo-1775494165568-42c0fbb4c782

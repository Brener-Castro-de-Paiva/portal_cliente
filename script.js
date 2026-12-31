// CONFIGURAÇÃO DO SUPABASE

const SUPABASE_URL = "https://jmxtodoxnwoebsjttuld.supabase.co";

const SUPABASE_KEY = "sb_publishable_YDupmBrVEm6i00kIkodNqA_gfNxOKq_";

const banco = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const $ = id => document.getElementById(id);

let usuario = null;


function mensagem(texto) {
    $("mensagem").textContent = texto;
}


// AUTENTICAÇÃO

$("form-auth").addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = $("email").value.trim();
    const password = $("senha").value;

    const cadastrar =
        event.submitter?.value === "cadastrar";

    try {

        let resultado;

        if (cadastrar) {

            resultado = await banco.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: window.location.origin
                        + window.location.pathname
                }
            });

        } else {

            resultado = await banco.auth.signInWithPassword({
                email,
                password
            });

        }

        if (resultado.error) {
            throw resultado.error;
        }

        if (!resultado.data.session) {

            mensagem(
                "Confira seu e-mail para confirmar o cadastro."
            );

            return;
        }

        $("senha").value = "";

        await abrirPainel(resultado.data.user);

    } catch (erro) {

        // Exibe o motivo retornado pelo Supabase sem registrar credenciais.
        const codigo = erro.code || erro.name || "auth_error";

        console.error("Falha de autenticação:", {
            codigo,
            status: erro.status,
            mensagem: erro.message
        });

        mensagem("Erro [" + codigo + "]: " + erro.message);

    }

});


// ABRIR PAINEL

async function abrirPainel(user) {

    usuario = user;

    $("autenticacao").hidden = true;
    $("painel").hidden = false;

    mensagem("");

    await carregarPerfil();
    await carregarPublicacoes();

}


// CARREGAR PERFIL

async function carregarPerfil() {

    const { data, error } = await banco
        .from("clientes")
        .select("nome, cpf")
        .eq("id", usuario.id)
        .maybeSingle();

    if (error) {
        mensagem(error.message);
        return;
    }

    $("nome").value = data?.nome || "";
    $("cpf").value = data?.cpf || "";

    $("saudacao").textContent = data
        ? "Bem-vindo, " + data.nome
        : "Complete seu cadastro";

}


// SALVAR CADASTRO

$("form-perfil").addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!usuario) return;

    const nome = $("nome").value.trim();
    const cpf = $("cpf").value.trim();

    const { error } = await banco
        .from("clientes")
        .upsert({
            id: usuario.id,
            nome: nome,
            cpf: cpf
        });

    if (error) {

        mensagem("Erro: " + error.message);
        return;

    }

    $("saudacao").textContent = "Bem-vindo, " + nome;

    mensagem("Cadastro salvo com sucesso!");

});


// CARREGAR PUBLICAÇÕES

async function carregarPublicacoes() {

    if (!usuario) return;

    const lista = $("lista-publicacoes");

    lista.textContent = "Carregando...";

    const { data, error } = await banco
        .from("publicacoes")
        .select("*")
        .eq("cliente_id", usuario.id)
        .order("data_publicacao", {
            ascending: false
        });

    lista.replaceChildren();

    if (error) {
        lista.textContent = error.message;
        return;
    }

    if (data.length === 0) {

        lista.textContent =
            "Nenhuma publicação disponível.";

        return;
    }

    data.forEach(publicacao => {

        const card = document.createElement("article");
        card.className = "publicacao";

        const dataTexto = document.createElement("p");
        dataTexto.className = "data";

        dataTexto.textContent =
            publicacao.data_publicacao
                ?.split("-").reverse().join("/") || "";

        const titulo = document.createElement("h3");
        titulo.textContent = publicacao.titulo;

        const processo = document.createElement("p");
        processo.textContent =
            "Processo: " + publicacao.numero_processo;

        const conteudo = document.createElement("p");
        conteudo.textContent = publicacao.conteudo;

        card.append(dataTexto, titulo, processo, conteudo);

        lista.appendChild(card);

    });

}


// ATUALIZAR PUBLICAÇÕES

$("atualizar").addEventListener(
    "click",
    carregarPublicacoes
);


// ENCERRAR SESSÃO

$("sair").addEventListener("click", async () => {

    const { error } = await banco.auth.signOut();

    if (error) {
        mensagem(error.message);
        return;
    }

    usuario = null;

    $("painel").hidden = true;
    $("autenticacao").hidden = false;

    $("form-perfil").reset();
    $("form-auth").reset();
    $("lista-publicacoes").replaceChildren();
    $("saudacao").textContent = "Meu cadastro";

    mensagem("Sessão encerrada.");

});


// VERIFICAR SESSÃO EXISTENTE

async function iniciar() {

    const { data, error } = await banco.auth.getUser();

    if (!error && data.user) {

        await abrirPainel(data.user);

    }

}

iniciar();
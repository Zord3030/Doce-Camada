--
-- PostgreSQL database dump
--

\restrict 8o16NiPf9VtTDSfF9LPxeYHI4Stbv62H7QMPb1MV2IRWAKl9sEpH1MbiCj2csMX

-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.7

-- Started on 2026-12-18 17:50:20

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 247 (class 1259 OID 16494)
-- Name: bolo_decoracoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bolo_decoracoes (
    id_bolo integer NOT NULL,
    id_componente integer NOT NULL,
    quantidade integer DEFAULT 1 NOT NULL,
    CONSTRAINT bolo_decoracoes_quantidade_check CHECK ((quantidade > 0))
);


--
-- TOC entry 244 (class 1259 OID 16435)
-- Name: bolos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bolos (
    id_bolo integer NOT NULL,
    id_utilizador integer NOT NULL,
    id_cobertura integer NOT NULL,
    nome_bolo character varying(120) NOT NULL,
    tamanho character varying(10) NOT NULL,
    preco_base numeric(8,2) NOT NULL,
    preco_total_estimado numeric(10,2) NOT NULL,
    tipo_destaque character varying(10) DEFAULT 'nenhum'::character varying NOT NULL,
    data_criacao timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    numero_velas character varying(3),
    CONSTRAINT bolos_check CHECK ((preco_total_estimado >= preco_base)),
    CONSTRAINT bolos_numero_velas_check CHECK (((numero_velas)::text ~ '^[0-9]{1,3}$'::text)),
    CONSTRAINT bolos_preco_base_check CHECK ((preco_base >= (0)::numeric)),
    CONSTRAINT bolos_tamanho_check CHECK (((tamanho)::text = ANY ((ARRAY['pequeno'::character varying, 'medio'::character varying, 'grande'::character varying])::text[]))),
    CONSTRAINT bolos_tipo_destaque_check CHECK (((tipo_destaque)::text = ANY ((ARRAY['nenhum'::character varying, 'chefe'::character varying, 'clientes'::character varying])::text[])))
);


--
-- TOC entry 243 (class 1259 OID 16434)
-- Name: bolos_id_bolo_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.bolos ALTER COLUMN id_bolo ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.bolos_id_bolo_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 246 (class 1259 OID 16466)
-- Name: camadas_bolo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.camadas_bolo (
    id_camada integer NOT NULL,
    id_bolo integer NOT NULL,
    id_massa integer NOT NULL,
    id_recheio integer,
    numero_camada integer NOT NULL,
    CONSTRAINT camadas_bolo_numero_camada_check CHECK (((numero_camada >= 1) AND (numero_camada <= 4)))
);


--
-- TOC entry 245 (class 1259 OID 16465)
-- Name: camadas_bolo_id_camada_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.camadas_bolo ALTER COLUMN id_camada ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.camadas_bolo_id_camada_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 242 (class 1259 OID 16417)
-- Name: componentes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.componentes (
    id_componente integer NOT NULL,
    nome character varying(100) NOT NULL,
    categoria character varying(10) NOT NULL,
    descricao text,
    preco numeric(8,2) NOT NULL,
    imagem_url text,
    ativo boolean DEFAULT true NOT NULL,
    CONSTRAINT componentes_categoria_check CHECK (((categoria)::text = ANY ((ARRAY['massa'::character varying, 'recheio'::character varying, 'cobertura'::character varying, 'decoracao'::character varying])::text[]))),
    CONSTRAINT componentes_preco_check CHECK ((preco >= (0)::numeric))
);


--
-- TOC entry 241 (class 1259 OID 16416)
-- Name: componentes_id_componente_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.componentes ALTER COLUMN id_componente ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.componentes_id_componente_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 249 (class 1259 OID 16515)
-- Name: pre_reservas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pre_reservas (
    id_reserva integer NOT NULL,
    id_utilizador integer NOT NULL,
    id_bolo integer NOT NULL,
    codigo_reserva character varying(30) NOT NULL,
    data_pedido timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    data_entrega_pretendida date NOT NULL,
    preco_final numeric(10,2) NOT NULL,
    estado character varying(10) DEFAULT 'pendente'::character varying NOT NULL,
    observacoes text,
    CONSTRAINT pre_reservas_estado_check CHECK (((estado)::text = ANY ((ARRAY['pendente'::character varying, 'confirmada'::character varying, 'preparacao'::character varying, 'pronta'::character varying, 'entregue'::character varying, 'cancelada'::character varying])::text[]))),
    CONSTRAINT pre_reservas_preco_final_check CHECK ((preco_final >= (0)::numeric))
);


--
-- TOC entry 248 (class 1259 OID 16514)
-- Name: pre_reservas_id_reserva_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.pre_reservas ALTER COLUMN id_reserva ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.pre_reservas_id_reserva_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 240 (class 1259 OID 16398)
-- Name: utilizadores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.utilizadores (
    id_utilizador integer NOT NULL,
    nome character varying(100) NOT NULL,
    email character varying(100) NOT NULL,
    password_hash text NOT NULL,
    telefone character varying(15),
    tipo_perfil character varying(10) DEFAULT 'cliente'::character varying NOT NULL,
    data_registo timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    CONSTRAINT utilizadores_tipo_perfil_check CHECK (((tipo_perfil)::text = ANY ((ARRAY['cliente'::character varying, 'admin'::character varying])::text[])))
);


--
-- TOC entry 239 (class 1259 OID 16397)
-- Name: utilizadores_id_utilizador_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.utilizadores ALTER COLUMN id_utilizador ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.utilizadores_id_utilizador_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 4936 (class 2606 OID 16503)
-- Name: bolo_decoracoes bolo_decoracoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bolo_decoracoes
    ADD CONSTRAINT bolo_decoracoes_pkey PRIMARY KEY (id_bolo, id_componente);


--
-- TOC entry 4930 (class 2606 OID 16454)
-- Name: bolos bolos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bolos
    ADD CONSTRAINT bolos_pkey PRIMARY KEY (id_bolo);


--
-- TOC entry 4932 (class 2606 OID 16478)
-- Name: camadas_bolo camadas_bolo_id_bolo_numero_camada_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.camadas_bolo
    ADD CONSTRAINT camadas_bolo_id_bolo_numero_camada_key UNIQUE (id_bolo, numero_camada);


--
-- TOC entry 4934 (class 2606 OID 16476)
-- Name: camadas_bolo camadas_bolo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.camadas_bolo
    ADD CONSTRAINT camadas_bolo_pkey PRIMARY KEY (id_camada);


--
-- TOC entry 4926 (class 2606 OID 16433)
-- Name: componentes componentes_categoria_nome_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.componentes
    ADD CONSTRAINT componentes_categoria_nome_key UNIQUE (categoria, nome);


--
-- TOC entry 4928 (class 2606 OID 16431)
-- Name: componentes componentes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.componentes
    ADD CONSTRAINT componentes_pkey PRIMARY KEY (id_componente);


--
-- TOC entry 4938 (class 2606 OID 16535)
-- Name: pre_reservas pre_reservas_codigo_reserva_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pre_reservas
    ADD CONSTRAINT pre_reservas_codigo_reserva_key UNIQUE (codigo_reserva);


--
-- TOC entry 4940 (class 2606 OID 16533)
-- Name: pre_reservas pre_reservas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pre_reservas
    ADD CONSTRAINT pre_reservas_pkey PRIMARY KEY (id_reserva);


--
-- TOC entry 4922 (class 2606 OID 16547)
-- Name: utilizadores utilizadores_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.utilizadores
    ADD CONSTRAINT utilizadores_email_key UNIQUE (email);


--
-- TOC entry 4924 (class 2606 OID 16413)
-- Name: utilizadores utilizadores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.utilizadores
    ADD CONSTRAINT utilizadores_pkey PRIMARY KEY (id_utilizador);


--
-- TOC entry 4946 (class 2606 OID 16504)
-- Name: bolo_decoracoes bolo_decoracoes_id_bolo_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bolo_decoracoes
    ADD CONSTRAINT bolo_decoracoes_id_bolo_fkey FOREIGN KEY (id_bolo) REFERENCES public.bolos(id_bolo) ON DELETE CASCADE;


--
-- TOC entry 4947 (class 2606 OID 16509)
-- Name: bolo_decoracoes bolo_decoracoes_id_componente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bolo_decoracoes
    ADD CONSTRAINT bolo_decoracoes_id_componente_fkey FOREIGN KEY (id_componente) REFERENCES public.componentes(id_componente);


--
-- TOC entry 4941 (class 2606 OID 16460)
-- Name: bolos bolos_id_cobertura_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bolos
    ADD CONSTRAINT bolos_id_cobertura_fkey FOREIGN KEY (id_cobertura) REFERENCES public.componentes(id_componente);


--
-- TOC entry 4942 (class 2606 OID 16455)
-- Name: bolos bolos_id_utilizador_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bolos
    ADD CONSTRAINT bolos_id_utilizador_fkey FOREIGN KEY (id_utilizador) REFERENCES public.utilizadores(id_utilizador);


--
-- TOC entry 4943 (class 2606 OID 16479)
-- Name: camadas_bolo camadas_bolo_id_bolo_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.camadas_bolo
    ADD CONSTRAINT camadas_bolo_id_bolo_fkey FOREIGN KEY (id_bolo) REFERENCES public.bolos(id_bolo) ON DELETE CASCADE;


--
-- TOC entry 4944 (class 2606 OID 16484)
-- Name: camadas_bolo camadas_bolo_id_massa_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.camadas_bolo
    ADD CONSTRAINT camadas_bolo_id_massa_fkey FOREIGN KEY (id_massa) REFERENCES public.componentes(id_componente);


--
-- TOC entry 4945 (class 2606 OID 16489)
-- Name: camadas_bolo camadas_bolo_id_recheio_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.camadas_bolo
    ADD CONSTRAINT camadas_bolo_id_recheio_fkey FOREIGN KEY (id_recheio) REFERENCES public.componentes(id_componente);


--
-- TOC entry 4948 (class 2606 OID 16541)
-- Name: pre_reservas pre_reservas_id_bolo_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pre_reservas
    ADD CONSTRAINT pre_reservas_id_bolo_fkey FOREIGN KEY (id_bolo) REFERENCES public.bolos(id_bolo);


--
-- TOC entry 4949 (class 2606 OID 16536)
-- Name: pre_reservas pre_reservas_id_utilizador_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pre_reservas
    ADD CONSTRAINT pre_reservas_id_utilizador_fkey FOREIGN KEY (id_utilizador) REFERENCES public.utilizadores(id_utilizador);


-- Completed on 2026-12-18 17:50:20

--
-- PostgreSQL database dump complete
--

\unrestrict 8o16NiPf9VtTDSfF9LPxeYHI4Stbv62H7QMPb1MV2IRWAKl9sEpH1MbiCj2csMX


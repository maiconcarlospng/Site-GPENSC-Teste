"""Localiza URLs pelo YAML e altera somente os valores das capas."""
import json
import yaml


def capas(texto):
    root = yaml.compose(texto, Loader=getattr(yaml, "CSafeLoader", yaml.SafeLoader))
    if not isinstance(root, yaml.MappingNode):
        return
    for key, itens in root.value:
        if key.value != "itens" or not isinstance(itens, yaml.SequenceNode):
            continue
        for row in itens.value:
            if not isinstance(row, yaml.MappingNode):
                continue
            fields = {k.value: v for k, v in row.value if isinstance(v, yaml.ScalarNode)}
            post = fields.get("url") or fields.get("link")
            image = fields.get("imagem")
            if post and image:
                yield post.value, image


def atualizar(texto, resolver):
    patches = []
    for post, image in capas(texto):
        nova = resolver(post, image.value)
        if nova and nova != image.value:
            patches.append((image.start_mark.index, image.end_mark.index, json.dumps(nova, ensure_ascii=False)))
    for start, end, value in sorted(patches, reverse=True):
        # Blocos dobrados (>) incluem a quebra de linha final.
        texto = texto[:start] + value + ("\n" if texto[end-1:end] == "\n" else "") + texto[end:]
    return texto, len(patches)
